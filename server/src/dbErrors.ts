// Turns raw MongoDB / network errors into a plain-English cause and fix.
export type Diagnosis = { cause: string; fix: string };

export function explainMongoError(err: unknown, uri = ""): Diagnosis {
  const e = err as { message?: string; code?: string; codeName?: string; reason?: unknown };
  const m = `${e?.message ?? ""} ${e?.code ?? ""} ${e?.codeName ?? ""}`;
  const atlas = uri.startsWith("mongodb+srv://");
  if (/querySrv (ECONNREFUSED|ETIMEOUT|ESERVFAIL)/i.test(m))
    return { cause: "Your computer could not look up the Atlas address (DNS SRV lookup failed).", fix: 'Add DNS_SERVERS=8.8.8.8,1.1.1.1 to server/.env, or switch networks (try a phone hotspot). On a Mac this is common on campus Wi-Fi and with some VPNs.' };
  if (/ENOTFOUND|querySrv ENODATA/i.test(m))
    return { cause: "The database address in MONGO_URI does not exist.", fix: "Copy the real connection string from Atlas: Clusters > Connect > Drivers. The part after @ must look like cluster0.ab1cd.mongodb.net." };
  if (/bad auth|Authentication failed|AuthenticationFailed/i.test(m))
    return { cause: "The database username or password in MONGO_URI is wrong.", fix: "Check the user in Atlas > Database Access. Use a password with letters and numbers only, and remove the < > brackets." };
  if (/already exists with different case/i.test(m))
    return { cause: "The database name differs only in upper/lower case from an existing one.", fix: "Use the lowercase name smartguide in MONGO_URI (…mongodb.net/smartguide?…)." };
  if (/ECONNREFUSED/i.test(m) && !atlas)
    return { cause: "No MongoDB server is running on this computer.", fix: "Start it (Mac: brew services start mongodb-community; Windows: start the MongoDB service), or use your Atlas connection string." };
  if (/Server selection timed out|ReplicaSetNoPrimary|timed out|ETIMEDOUT|ECONNRESET|SSL|TLS/i.test(m))
    return atlas
      ? { cause: "Atlas did not answer. Usually your internet address (IP) is not on the Atlas access list, or the network blocks port 27017.", fix: "In Atlas open Network Access > Add IP Address > Add Current IP Address (or 0.0.0.0/0 for class use). Turn off VPNs, or try a phone hotspot." }
      : { cause: "The database server did not answer in time.", fix: "Check that MongoDB is running and that the address and port in MONGO_URI are right." };
  return { cause: e?.message || "Unknown database error.", fix: 'Run "npm run doctor" in the server folder for a step-by-step check.' };
}

// Hides the password when a connection string is printed.
export const maskUri = (uri: string) => uri.replace(/\/\/([^:/@]+):([^@]+)@/, "//$1:****@");
