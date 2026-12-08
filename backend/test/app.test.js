import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, it } from "node:test";
import request from "supertest";
import ExcelJS from "exceljs";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/db.js";

const config = {
  frontendOrigins: ["http://localhost:3000"],
  jwtSecret: "test-secret-with-more-than-thirty-two-characters",
  secureCookies: false,
  cookieSameSite: "lax",
  publicAppUrl: "http://localhost:3000",
  postmarkServerToken: "test-postmark-token",
  postmarkFromEmail: "Praisify <accounts@example.com>",
};
const razorpayConfig = {
  ...config,
  razorpayKeyId: "rzp_test_id",
  razorpayKeySecret: "razorpay-test-secret",
  razorpayMonthlyPlanId: "plan_monthly",
  razorpayAnnualPlanId: "plan_annual",
  razorpayMonthlyOfferId: "offer_intro",
  razorpayWebhookSecret: "razorpay-webhook-secret",
};

function emailToken(message) {
  const link = /https?:\/\/\S+/.exec(message.text)[0].replace(/[.,]$/, "");
  return new URL(link).searchParams.get("token");
}

describe("Praisify API", () => {
  let db;
  let app;
  let client;
  let sentEmails;

  beforeEach(async () => {
    db = await createDatabase(":memory:");
    sentEmails = [];
    app = createApp({ db, config, sendEmailImpl: async (message) => sentEmails.push(message) });
    client = request.agent(app);
  });

  afterEach(async () => db.close());

  async function signUp(agent = client, email = "owner@example.com") {
    const response = await agent.post("/api/auth/register")
      .send({ email, password: "password-123" })
    if (response.status === 201) {
      const message = sentEmails.findLast((item) => item.to === email.toLowerCase());
      await agent.post("/api/auth/verify-email").send({ token: emailToken(message) }).expect(200);
      response.body.user = await db.get("SELECT id, email FROM users WHERE email = ?", [email.toLowerCase()]);
      await agent.post("/api/auth/login")
        .send({ email, password: "password-123" })
        .expect(200);
    }
    return response;
  }

  it("creates an unverified email account and requires verification before sign-in", async () => {
    const response = await client.post("/api/auth/register")
      .send({ email: "owner@example.com", password: "password-123" })
      .expect(201);
    assert.equal(response.status, 201);
    assert.equal(response.body.message, "Check your email for a verification link.");
    assert.equal(response.headers["set-cookie"], undefined);
    assert.match(sentEmails[0].subject, /Verify your Praisify email/);

    await client.post("/api/auth/login")
      .send({ email: "owner@example.com", password: "password-123" })
      .expect(403);
    const token = emailToken(sentEmails[0]);
    await client.post("/api/auth/verify-email").send({ token }).expect(200);
    await client.post("/api/auth/verify-email").send({ token }).expect(400);

    const login = await client.post("/api/auth/login")
      .send({ email: "owner@example.com", password: "password-123" })
      .expect(200);
    assert.match(login.headers["set-cookie"][0], /HttpOnly/i);
    assert.equal((await client.get("/api/auth/me").expect(200)).body.user.id, (await db.get("SELECT id FROM users WHERE email = ?", ["owner@example.com"])).id);
    assert.equal((await client.get("/api/me").expect(200)).body.tier, "free");
  });

  it("sends account verification mail through the configured Postmark API", async () => {
    let requestBody;
    let requestHeaders;
    app = createApp({
      db,
      config,
      fetchImpl: async (url, options) => {
        assert.equal(url, "https://api.postmarkapp.com/email");
        requestBody = JSON.parse(options.body);
        requestHeaders = options.headers;
        return { ok: true, status: 200 };
      },
    });
    client = request.agent(app);
    await client.post("/api/auth/register")
      .send({ email: "postmark@example.com", password: "password-123" })
      .expect(201);
    assert.equal(requestHeaders["X-Postmark-Server-Token"], config.postmarkServerToken);
    assert.equal(requestBody.From, config.postmarkFromEmail);
    assert.equal(requestBody.To, "postmark@example.com");
    assert.equal(requestBody.MessageStream, "outbound");
    assert.match(requestBody.TextBody, /verify-email\?token=/);
  });

  it("resends verification privately, resets passwords, and revokes existing sessions", async () => {
    await client.post("/api/auth/register").send({ email: "owner@example.com", password: "password-123" }).expect(201);
    await client.post("/api/auth/verification/resend").send({ email: "owner@example.com" }).expect(202);
    const verifyToken = emailToken(sentEmails.at(-1));
    await client.post("/api/auth/verify-email").send({ token: verifyToken }).expect(200);
    const oldSession = request.agent(app);
    await oldSession.post("/api/auth/login").send({ email: "owner@example.com", password: "password-123" }).expect(200);
    await client.post("/api/auth/password/forgot").send({ email: "missing@example.com" }).expect(202);
    await client.post("/api/auth/password/forgot").send({ email: "owner@example.com" }).expect(202);
    const resetToken = emailToken(sentEmails.at(-1));
    await client.post("/api/auth/password/reset").send({ token: resetToken, password: "new-password-123" }).expect(200);
    await oldSession.get("/api/me").expect(401);
    await client.post("/api/auth/login").send({ email: "owner@example.com", password: "password-123" }).expect(401);
    await client.post("/api/auth/login").send({ email: "owner@example.com", password: "new-password-123" }).expect(200);
    await client.post("/api/auth/password/reset").send({ token: resetToken, password: "another-password-123" }).expect(400);
  });

  it("validates credentials and prevents duplicate email accounts", async () => {
    await client.post("/api/auth/register")
      .send({ email: "not-an-email", password: "short" })
      .expect(400);

    assert.equal((await signUp()).status, 201);
    await client.post("/api/auth/register")
      .send({ email: "OWNER@example.com", password: "password-123" })
      .expect(409);

    await client.post("/api/auth/login")
      .send({ email: "owner@example.com", password: "incorrect-password" })
      .expect(401);
  });

  it("allows email/password login and clears the session on logout", async () => {
    assert.equal((await signUp()).status, 201);
    const loginClient = request.agent(app);
    const login = await loginClient.post("/api/auth/login")
      .send({ email: "OWNER@example.com", password: "password-123" })
      .expect(200);
    assert.equal(login.body.user.email, "owner@example.com");
    await loginClient.get("/api/auth/me").expect(200);

    await loginClient.post("/api/auth/logout").expect(204);
    await loginClient.get("/api/auth/me").expect(401);
  });

  it("explains when Google sign-in has not been configured", async () => {
    const response = await client.get("/api/auth/google").expect(302);
    assert.equal(response.headers.location, "http://localhost:3000/sign-in?auth_error=google_not_configured");
  });

  it("signs a verified Google account in and creates its Praisify account", async () => {
    let appCalls = 0;
    const googleConfig = {
      ...config,
      googleClientId: "google-client-id",
      googleClientSecret: "google-client-secret",
      googleRedirectUri: "http://localhost:4000/api/auth/google/callback",
    };
    app = createApp({
      db,
      config: googleConfig,
      sendEmailImpl: async (message) => sentEmails.push(message),
      fetchImpl: async (url, options) => {
        appCalls += 1;
        if (url === "https://oauth2.googleapis.com/token") {
          assert.equal(options.method, "POST");
          assert.match(options.body.toString(), /code=google-code/);
          return { ok: true, json: async () => ({ access_token: "google-access-token" }) };
        }
        assert.equal(url, "https://openidconnect.googleapis.com/v1/userinfo");
        assert.equal(options.headers.Authorization, "Bearer google-access-token");
        return {
          ok: true,
          json: async () => ({
            sub: "google-user-id",
            email: "Google.Owner@example.com",
            email_verified: true,
          }),
        };
      },
    });
    client = request.agent(app);

    const start = await client.get("/api/auth/google").expect(302);
    const authorization = new URL(start.headers.location);
    const state = authorization.searchParams.get("state");
    assert.equal(authorization.origin, "https://accounts.google.com");
    assert.equal(authorization.searchParams.get("client_id"), googleConfig.googleClientId);
    assert.equal(authorization.searchParams.get("redirect_uri"), googleConfig.googleRedirectUri);
    assert.match(start.headers["set-cookie"][0], /HttpOnly/i);

    const callback = await client.get(`/api/auth/google/callback?code=google-code&state=${state}`).expect(302);
    assert.equal(callback.headers.location, "http://localhost:3000/dashboard");
    assert.equal(appCalls, 2);
    const session = await client.get("/api/auth/me").expect(200);
    assert.equal(session.body.user.email, "google.owner@example.com");
    assert.equal((await client.get("/api/me").expect(200)).body.tier, "free");
  });

  it("rejects a Google callback with an invalid OAuth state", async () => {
    const response = await client.get("/api/auth/google/callback?code=google-code&state=wrong").expect(302);
    assert.equal(response.headers.location, "http://localhost:3000/sign-in?auth_error=google_invalid_state");
  });

  it("creates an INR subscription and grants Pro only after server-side verification", async () => {
    let createdSubscription;
    app = createApp({
      db,
      config: razorpayConfig,
      sendEmailImpl: async (message) => sentEmails.push(message),
      fetchImpl: async (url, options) => {
        if (url.endsWith("/subscriptions") && options.method === "POST") {
          createdSubscription = JSON.parse(options.body);
          return {
            ok: true,
            json: async () => ({ id: "sub_monthly_1", status: "created", start_at: null }),
          };
        }
        assert.equal(url, "https://api.razorpay.com/v1/subscriptions/sub_monthly_1");
        return {
          ok: true,
          json: async () => ({
            id: "sub_monthly_1",
            plan_id: "plan_monthly",
            status: "authenticated",
            current_start: Math.floor(Date.now() / 1000),
            current_end: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
            start_at: null,
          }),
        };
      },
    });
    client = request.agent(app);
    assert.equal((await signUp()).status, 201);
    await client.get("/api/billing/config").expect(200).expect(({ body }) => assert.equal(body.enabled, true));

    const checkout = await client.post("/api/billing/subscribe").send({ plan: "monthly" }).expect(201);
    assert.equal(checkout.body.subscription_id, "sub_monthly_1");
    assert.equal(checkout.body.key_id, razorpayConfig.razorpayKeyId);
    assert.deepEqual(createdSubscription, {
      plan_id: "plan_monthly",
      offer_id: "offer_intro",
      total_count: 120,
      quantity: 1,
      customer_notify: true,
      notes: { user_id: (await client.get("/api/auth/me").expect(200)).body.user.id, plan: "monthly" },
    });

    const paymentId = "pay_test_1";
    const signature = createHmac("sha256", razorpayConfig.razorpayKeySecret)
      .update(`${paymentId}|sub_monthly_1`)
      .digest("hex");
    const verified = await client.post("/api/billing/verify")
      .send({
        razorpay_payment_id: paymentId,
        razorpay_subscription_id: "sub_monthly_1",
        razorpay_signature: signature,
      })
      .expect(200);
    assert.equal(verified.body.verified, true);
    assert.equal(verified.body.profile.tier, "pro");
    assert.equal(verified.body.profile.billing.plan, "monthly");
    assert.equal(verified.body.profile.billing.status, "authenticated");
  });

  it("verifies Razorpay webhooks and updates subscription access", async () => {
    app = createApp({
      db,
      config: razorpayConfig,
      sendEmailImpl: async (message) => sentEmails.push(message),
      fetchImpl: async () => { throw new Error("Unexpected provider call"); },
    });
    client = request.agent(app);
    const account = await signUp();
    assert.equal(account.status, 201);
    await db.run("UPDATE users SET tier = 'pro' WHERE id = ?", [account.body.user.id]);
    await db.run(`
      INSERT INTO billing_subscriptions (
        razorpay_subscription_id, user_id, plan, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `, ["sub_webhook_1", account.body.user.id, "monthly", "active", new Date().toISOString(), new Date().toISOString()]);

    const payload = JSON.stringify({
      event: "subscription.halted",
      payload: { subscription: { entity: { id: "sub_webhook_1", status: "halted" } } },
    });
    const signature = createHmac("sha256", razorpayConfig.razorpayWebhookSecret).update(payload).digest("hex");
    await request(app).post("/api/webhooks/razorpay")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", signature)
      .send(payload)
      .expect(200);
    const profile = await client.get("/api/me").expect(200);
    assert.equal(profile.body.tier, "free");

    await request(app).post("/api/webhooks/razorpay")
      .set("Content-Type", "application/json")
      .set("x-razorpay-signature", "00".repeat(32))
      .send(payload)
      .expect(400);
  });

  it("stores, moderates, and serves testimonials only to their owner and public widget", async () => {
    const account = await signUp();
    const profileId = account.body.user.id;

    const privateSubmission = await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({
        client_name: "Maya Chen",
        client_role: "Founder",
        content: "Great work.",
        rating: 5,
        answers: {},
      })
      .expect(201);
    assert.equal(privateSubmission.body.public_display_consent, false);
    assert.equal(privateSubmission.body.is_approved, false);

    const submission = await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({
        client_name: "Jordan Lee",
        client_role: "Founder",
        content: "I consent to public display.",
        rating: 4,
        answers: {},
        public_display_consent: true,
      })
      .expect(201);
    assert.equal(submission.body.public_display_consent, true);
    await db.run("UPDATE testimonials SET answers = ? WHERE id = ?", [
      JSON.stringify([{ question_id: "private", label: "Private answer", value: "Only for the business" }]),
      submission.body.id,
    ]);

    await db.run(`
      INSERT INTO testimonials (
        id, profile_id, client_name, client_role, content, rating, answers, is_approved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ["legacy-approved", profileId, "Legacy Reviewer", "", "Previously approved without consent.", 5, "[]", 1, new Date().toISOString()]);

    const list = await client.get("/api/testimonials").expect(200);
    assert.equal(list.body.length, 3);
    assert.equal(list.body.find((item) => item.id === privateSubmission.body.id).public_display_consent, false);
    assert.equal(list.body.find((item) => item.id === submission.body.id).public_display_consent, true);

    await client.patch(`/api/testimonials/${privateSubmission.body.id}`)
      .send({ is_approved: true })
      .expect(200);
    await client.patch(`/api/testimonials/${submission.body.id}`)
      .send({ is_approved: true })
      .expect(200);
    const widget = await request(app).get(`/api/public/widget/${profileId}`).expect(200);
    assert.equal(widget.body.testimonials.length, 1);
    assert.equal(widget.body.testimonials[0].client_name, "Jordan Lee");
    assert.equal("answers" in widget.body.testimonials[0], false);
    assert.equal("public_display_consent" in widget.body.testimonials[0], false);
    assert.deepEqual(widget.body.summary, { count: 1, average: 4 });

    const otherOwner = request.agent(app);
    assert.equal((await signUp(otherOwner, "other@example.com")).status, 201);
    await otherOwner.patch(`/api/testimonials/${submission.body.id}`)
      .send({ is_approved: false })
      .expect(404);

    await client.delete(`/api/testimonials/${submission.body.id}`).expect(204);
    const emptyWidget = await request(app).get(`/api/public/widget/${profileId}`).expect(200);
    assert.equal(emptyWidget.body.testimonials.length, 0);
  });

  it("tracks onboarding milestones and activates only after an approved review and an embedded widget load", async () => {
    const account = await signUp(client, "embed-first@example.com");
    const profileId = account.body.user.id;
    let profile = (await client.get("/api/me").expect(200)).body;
    assert.equal(profile.first_review_approved, false);
    assert.equal(profile.widget_live_at, null);
    assert.equal(profile.activated_at, null);

    profile = (await client.put("/api/me/form").send(profile.form_settings).expect(200)).body;
    assert.ok(profile.onboarding_form_completed_at);
    const shared = await client.post("/api/onboarding/share-link").expect(200);
    assert.ok(shared.body.onboarding_link_shared_at);
    assert.equal(
      (await client.post("/api/onboarding/share-link").expect(200)).body.onboarding_link_shared_at,
      shared.body.onboarding_link_shared_at,
    );

    await request(app).get(`/api/public/widget/${profileId}`).expect(200);
    profile = (await client.get("/api/me").expect(200)).body;
    assert.equal(profile.widget_live_at, null);

    await request(app).get(`/api/public/widget/${profileId}?embedded=true`).expect(200);
    profile = (await client.get("/api/me").expect(200)).body;
    assert.ok(profile.widget_live_at);
    assert.equal(profile.activated_at, null);

    const submission = await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({
        client_name: "Taylor",
        content: "A first review.",
        rating: 5,
        answers: {},
        public_display_consent: true,
      })
      .expect(201);
    await client.patch(`/api/testimonials/${submission.body.id}`)
      .send({ is_approved: true })
      .expect(200);
    profile = (await client.get("/api/me").expect(200)).body;
    assert.equal(profile.first_review_approved, true);
    assert.ok(profile.activated_at);

    const approvalFirst = request.agent(app);
    const second = await signUp(approvalFirst, "approval-first@example.com");
    const secondId = second.body.user.id;
    const secondSubmission = await request(app).post(`/api/public/testimonials/${secondId}`)
      .send({
        client_name: "Morgan",
        content: "Another first review.",
        rating: 5,
        answers: {},
        public_display_consent: true,
      })
      .expect(201);
    await approvalFirst.patch(`/api/testimonials/${secondSubmission.body.id}`)
      .send({ is_approved: true })
      .expect(200);
    profile = (await approvalFirst.get("/api/me").expect(200)).body;
    assert.equal(profile.first_review_approved, true);
    assert.equal(profile.widget_live_at, null);
    assert.equal(profile.activated_at, null);
    await request(app).get(`/api/public/widget/${secondId}?embedded=true`).expect(200);
    profile = (await approvalFirst.get("/api/me").expect(200)).body;
    assert.ok(profile.activated_at);
  });

  it("tracks labeled collection links and exports owner-scoped filtered CSV and Excel reports", async () => {
    const account = await signUp();
    const profileId = account.body.user.id;
    const source = await client.post("/api/sources").send({ name: "Instagram" }).expect(201);
    const general = (await client.get("/api/sources").expect(200)).body
      .find((item) => item.name === "General");

    await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({
        source_id: source.body.id,
        client_name: "Maya Chen",
        client_role: "Founder",
        content: "Instagram campaign review.",
        rating: 5,
        answers: {},
      })
      .expect(201);
    await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({
        client_name: "Sam Lee",
        content: "General feedback.",
        rating: 3,
        answers: {},
      })
      .expect(201);
    await db.run(`
      INSERT INTO testimonials (
        id, profile_id, client_name, client_role, content, rating, answers, is_approved, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, ["legacy-1", profileId, "Legacy Reviewer", "", "Imported before source tracking.", 4, "[]", 0, new Date().toISOString()]);

    const listing = await client.get("/api/testimonials").expect(200);
    assert.equal(listing.body.find((item) => item.client_name === "Maya Chen").source_name, "Instagram");
    assert.equal(listing.body.find((item) => item.client_name === "Sam Lee").source_id, general.id);
    assert.equal(listing.body.find((item) => item.client_name === "Legacy Reviewer").source_name, "Legacy / untagged");
    assert.equal((await client.get("/api/sources").expect(200)).body
      .find((item) => item.id === source.body.id).review_count, 1);

    const csv = await client.get(`/api/testimonials/export?format=csv&source_id=${source.body.id}&rating=5&status=pending`)
      .expect(200);
    assert.match(csv.headers["content-disposition"], /praisify-feedback-.*\.csv/);
    assert.match(csv.text, /Maya Chen/);
    assert.doesNotMatch(csv.text, /Sam Lee/);

    const allCsv = await client.get("/api/testimonials/export?format=csv&scope=all&rating=5").expect(200);
    assert.match(allCsv.text, /Maya Chen/);
    assert.match(allCsv.text, /Sam Lee/);
    const legacyCsv = await client.get("/api/testimonials/export?format=csv&source_id=legacy").expect(200);
    assert.match(legacyCsv.text, /Legacy Reviewer/);
    assert.doesNotMatch(legacyCsv.text, /Maya Chen|Sam Lee/);

    const workbookResponse = await client.get(`/api/testimonials/export?format=xlsx&source_id=${source.body.id}`)
      .buffer(true)
      .parse((response, callback) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);
    assert.match(workbookResponse.headers["content-type"], /spreadsheetml\.sheet/);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(workbookResponse.body);
    assert.equal(workbook.getWorksheet("Feedback").getRow(2).getCell(1).value, "Maya Chen");

    await client.get(`/api/testimonials/export?format=csv&source_id=${source.body.id}`)
      .expect(200);
    const otherOwner = request.agent(app);
    assert.equal((await signUp(otherOwner, "other@example.com")).status, 201);
    const otherCsv = await otherOwner.get("/api/testimonials/export?format=csv").expect(200);
    assert.doesNotMatch(otherCsv.text, /Maya Chen|Sam Lee/);
    await otherOwner.get(`/api/testimonials/export?format=csv&source_id=${source.body.id}`).expect(400);
  });

  it("stores form and widget settings while keeping Pro features server-gated", async () => {
    const account = await signUp();
    const profile = await client.get("/api/me").expect(200);
    await client.put("/api/me/form").send(profile.body.form_settings).expect(200);
    await client.put("/api/me/widget").send(profile.body.widget_settings).expect(200);

    const proForm = {
      ...profile.body.form_settings,
      questions: [{
        id: "q_1",
        type: "short_text",
        label: "What did you like?",
        required: false,
        options: [],
      }],
    };
    await client.put("/api/me/form").send(proForm).expect(403);

    const publicProfile = await request(app).get(`/api/public/profiles/${account.body.user.id}`).expect(200);
    assert.equal(publicProfile.body.accepting, true);
    assert.deepEqual(publicProfile.body.form.questions, []);
  });

  it("deactivates an account without removing data and blocks sign-in and public collection", async () => {
    const account = await signUp();
    const profileId = account.body.user.id;
    const testimonial = await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({ client_name: "Maya", content: "Great service.", rating: 5 })
      .expect(201);
    const staleSession = request.agent(app);
    await staleSession.post("/api/auth/login")
      .send({ email: "owner@example.com", password: "password-123" })
      .expect(200);

    await client.post("/api/me/deactivate").expect(200);
    await staleSession.get("/api/me").expect(423);
    await staleSession.get("/api/auth/me").expect(423);
    const loginClient = request.agent(app);
    await loginClient.post("/api/auth/login")
      .send({ email: "owner@example.com", password: "password-123" })
      .expect(423);

    const retainedAccount = await db.get("SELECT deactivated_at, accepting FROM users WHERE id = ?", [profileId]);
    assert.ok(retainedAccount.deactivated_at);
    assert.equal(retainedAccount.accepting, 0);
    assert.ok(await db.get("SELECT id FROM testimonials WHERE id = ?", [testimonial.body.id]));
    await request(app).get(`/api/public/profiles/${profileId}`).expect(404);
    await request(app).get(`/api/public/widget/${profileId}`).expect(404);
  });

  it("pauses and resumes a subscription through the payment provider", async () => {
    const providerCalls = [];
    app = createApp({
      db,
      config: razorpayConfig,
      sendEmailImpl: async (message) => sentEmails.push(message),
      fetchImpl: async (url, options) => {
        providerCalls.push({ url, options });
        return { ok: true, json: async () => ({ status: url.endsWith("/pause") ? "paused" : "active" }) };
      },
    });
    client = request.agent(app);
    const account = await signUp();
    const now = new Date().toISOString();
    await db.run(`
      INSERT INTO billing_subscriptions (
        razorpay_subscription_id, user_id, plan, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `, ["sub_pause_1", account.body.user.id, "monthly", "active", now, now]);

    await client.post("/api/billing/pause").expect(200);
    assert.equal((await db.get("SELECT status FROM billing_subscriptions WHERE razorpay_subscription_id = ?", ["sub_pause_1"])).status, "paused");
    await client.post("/api/billing/resume").expect(200);
    assert.equal((await db.get("SELECT status FROM billing_subscriptions WHERE razorpay_subscription_id = ?", ["sub_pause_1"])).status, "active");
    assert.deepEqual(providerCalls.map(({ url, options }) => [url, JSON.parse(options.body)]), [
      ["https://api.razorpay.com/v1/subscriptions/sub_pause_1/pause", { pause_at: "now" }],
      ["https://api.razorpay.com/v1/subscriptions/sub_pause_1/resume", { resume_at: "now" }],
    ]);
  });

  it("allows renewal after a scheduled cancellation period ends", async () => {
    let subscriptionCreated = false;
    app = createApp({
      db,
      config: razorpayConfig,
      sendEmailImpl: async (message) => sentEmails.push(message),
      fetchImpl: async (url, options) => {
        assert.equal(url, "https://api.razorpay.com/v1/subscriptions");
        assert.equal(options.method, "POST");
        subscriptionCreated = true;
        return { ok: true, json: async () => ({ id: "sub_renewed_1", status: "created" }) };
      },
    });
    client = request.agent(app);
    const account = await signUp();
    const now = new Date().toISOString();
    const past = Math.floor(Date.now() / 1000) - 60;
    const future = Math.floor(Date.now() / 1000) + 60;
    await db.run("UPDATE users SET tier = 'pro' WHERE id = ?", [account.body.user.id]);
    await db.run(`
      INSERT INTO billing_subscriptions (
        razorpay_subscription_id, user_id, plan, status, pro_until, cancel_at_period_end, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, ["sub_ended_1", account.body.user.id, "monthly", "active", future, 1, now, now]);

    await client.post("/api/billing/subscribe")
      .send({ plan: "annual" })
      .expect(409);
    await db.run("UPDATE billing_subscriptions SET pro_until = ? WHERE razorpay_subscription_id = ?", [past, "sub_ended_1"]);
    await client.get("/api/me")
      .expect(200)
      .expect(({ body }) => assert.equal(body.tier, "free"));
    await client.post("/api/billing/subscribe")
      .send({ plan: "annual" })
      .expect(201);
    assert.equal(subscriptionCreated, true);
  });

  it("cancels the payment subscription and cascades account deletion", async () => {
    let cancellationBody;
    app = createApp({
      db,
      config: razorpayConfig,
      sendEmailImpl: async (message) => sentEmails.push(message),
      fetchImpl: async (url, options) => {
        assert.equal(url, "https://api.razorpay.com/v1/subscriptions/sub_delete_1/cancel");
        cancellationBody = JSON.parse(options.body);
        return { ok: true, json: async () => ({ status: "cancelled" }) };
      },
    });
    client = request.agent(app);
    const account = await signUp();
    const profileId = account.body.user.id;
    const testimonial = await request(app).post(`/api/public/testimonials/${profileId}`)
      .send({ client_name: "Maya", content: "Great service.", rating: 5 })
      .expect(201);
    const now = new Date().toISOString();
    await db.run(`
      INSERT INTO billing_subscriptions (
        razorpay_subscription_id, user_id, plan, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?)
    `, ["sub_delete_1", profileId, "monthly", "active", now, now]);

    await client.delete("/api/me").expect(204);
    assert.deepEqual(cancellationBody, { cancel_at_cycle_end: false });
    assert.equal(await db.get("SELECT id FROM users WHERE id = ?", [profileId]), undefined);
    assert.equal(await db.get("SELECT id FROM testimonials WHERE id = ?", [testimonial.body.id]), undefined);
    assert.equal(await db.get("SELECT razorpay_subscription_id FROM billing_subscriptions WHERE user_id = ?", [profileId]), undefined);
  });
});
