export async function POST() {
  try {
    // Clear the token cookie by setting an expired cookie
    const cookie = `token=; Path=/; HttpOnly; Max-Age=0; SameSite=Strict`;

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Set-Cookie": cookie, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Logout error:", e?.message || e);
    return new Response(JSON.stringify({ error: "Could not logout" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
