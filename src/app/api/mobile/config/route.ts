export function GET() {
  return Response.json({ googleWebClientId: process.env.GOOGLE_CLIENT_ID ?? "" });
}

