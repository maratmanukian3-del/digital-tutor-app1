import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createMockSupabaseClient } from "../integrations/supabase/client";
import { listDirectoryForAdmin } from "./directory.server";

describe("Auth isolation & database persistence", () => {
  test("signUp rejects duplicate emails and signIn enforces exact password", async () => {
    const client = createMockSupabaseClient();

    const regA = await client.auth.signUp({
      email: "UserA@Example.com",
      password: "secret-password-1",
    });
    assert.equal(regA.error, null);
    assert.ok(regA.data.user?.id);
    assert.ok(regA.data.session);

    // Registering with the same email (case-insensitive) must fail with user_already_exists
    const dupReg = await client.auth.signUp({
      email: "usera@example.com",
      password: "different-password",
    });
    assert.equal(dupReg.data.user, null);
    assert.equal(dupReg.data.session, null);
    assert.equal(dupReg.error?.code, "user_already_exists");

    // Wrong password must fail
    const badLogin = await client.auth.signInWithPassword({
      email: "usera@example.com",
      password: "wrong-password",
    });
    assert.equal(badLogin.data.user, null);
    assert.equal(badLogin.error?.code, "invalid_credentials");

    // Exact password succeeds
    const okLogin = await client.auth.signInWithPassword({
      email: "usera@example.com",
      password: "secret-password-1",
    });
    assert.equal(okLogin.error, null);
    assert.equal(okLogin.data.user?.email, "usera@example.com");
  });

  test("user_data and profiles stay strictly isolated per account", async () => {
    const client = createMockSupabaseClient();
    const regA = await client.auth.signUp({ email: "a@test.dev", password: "password123" });
    const idA = regA.data.user!.id;

    await client.from("profiles").upsert({
      id: idA,
      onboarded: true,
      profile: { fullName: "Tutor A", subject: "Math" },
    });
    await client.from("user_data").upsert({
      user_id: idA,
      key: "tutorflow.students.v2",
      value: [{ id: "s1", name: "Student One", price: 500 }],
    });

    const regB = await client.auth.signUp({ email: "b@test.dev", password: "password456" });
    const idB = regB.data.user!.id;

    const profB = await client.from("profiles").select("*").eq("id", idB).maybeSingle();
    assert.equal(profB.data?.onboarded, false);
    assert.deepEqual(profB.data?.profile, {});

    const dataB = await client
      .from("user_data")
      .select("value")
      .eq("user_id", idB)
      .eq("key", "tutorflow.students.v2")
      .maybeSingle();
    assert.equal(dataB.data, null);

    const dataA = await client
      .from("user_data")
      .select("value")
      .eq("user_id", idA)
      .eq("key", "tutorflow.students.v2")
      .maybeSingle();
    assert.deepEqual(dataA.data?.value, [{ id: "s1", name: "Student One", price: 500 }]);
  });

  test("admin directory never creates demo seed users", async () => {
    const { users } = await listDirectoryForAdmin();
    const hasSeed = users.some((u) => u.userId.startsWith("seed-tutor-"));
    assert.equal(hasSeed, false);
  });
});
