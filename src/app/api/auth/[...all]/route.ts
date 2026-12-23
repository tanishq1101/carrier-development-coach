import { getAuth } from "@/server/auth";
import { databaseReady } from "@/server/db";

const handler = async (request: Request) => {
  if (!databaseReady) return Response.json({ message: "Accounts aren't open yet: this site has no database connected." }, { status: 503 });
  return (await getAuth()).handler(request);
};
export { handler as GET, handler as POST };
