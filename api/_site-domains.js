import { Resolver } from "node:dns/promises";

export const customDomainsEnabled = () => process.env.STUDIO_CUSTOM_DOMAINS_ENABLED === "true";

export function vercelDomainClient() {
  const { VERCEL_TOKEN: token, VERCEL_PROJECT_ID: project, VERCEL_TEAM_ID: team } = process.env;
  if (!token || !project) return null;

  async function request(path, method = "GET", body) {
    const url = new URL(path, "https://api.vercel.com");
    if (team) url.searchParams.set("teamId", team);
    return fetch(url, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
  }

  return async function connection(host, proof) {
    const projectPath = `/projects/${encodeURIComponent(project)}/domains`;
    const domainPath = `/v9${projectPath}/${encodeURIComponent(host)}`;
    let response = await request(`/v10${projectPath}`, "POST", { name: host });
    if (response.status === 409) response = await request(domainPath);
    if (!response.ok) throw new Error(`Vercel domain: HTTP ${response.status}`);
    let domain = await response.json();

    const ownership = { type: "TXT", name: `_movento.${host}`, value: `movento=${proof}` };
    const configPath = `/v6/domains/${encodeURIComponent(host)}/config?projectIdOrName=${encodeURIComponent(project)}`;
    const [configResponse, owned] = await Promise.all([request(configPath), ownsDomain(ownership)]);
    if (!configResponse.ok) throw new Error(`Vercel DNS configuration: HTTP ${configResponse.status}`);
    const config = await configResponse.json();

    if (owned && !domain.verified) {
      const verified = await request(`${domainPath}/verify`, "POST");
      if (verified.ok) domain = await verified.json();
      else if (verified.status !== 400) throw new Error(`Vercel domain verification: HTTP ${verified.status}`);
    }

    const dns = [ownership];
    const apex = domain.apexName === host;
    const recommendation = (apex ? config.recommendedIPv4 : config.recommendedCNAME)?.find((record) => record.rank === 1);
    const target = apex ? recommendation?.value?.[0] : recommendation?.value;
    if (target) dns.push({ type: apex ? "A" : "CNAME", name: host, value: target });
    if (!domain.verified) {
      for (const { type, domain: name, value } of domain.verification || []) dns.push({ type, name, value });
    }

    const configured = config.misconfigured === false && ["A", "CNAME", "http"].includes(config.configuredBy);
    if (!target && !configured) throw new Error("Vercel did not recommend a DNS target");
    return { status: owned && domain.verified && configured ? "active" : "pending", dns };
  };
}

async function ownsDomain({ name, value }) {
  const resolver = new Resolver({ timeout: 2000, tries: 1 });
  try {
    return (await resolver.resolveTxt(name)).some((record) => record.join("") === value);
  } catch (error) {
    if (["ENODATA", "ENOTFOUND", "ETIMEOUT", "ESERVFAIL"].includes(error.code)) return false;
    throw error;
  }
}
