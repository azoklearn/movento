import { createHash, randomBytes } from "node:crypto";
import { renderSite } from "../shared/templates/index.js";
import { asObject, getSite, isTemplateSite, pageRecord, prevHtmlKey, redis, SITE_ID } from "./_saas-sites.js";
import { isTemplateRecord, templatePage } from "./_templates.js";

const INVITE_SECONDS = 7 * 86400;
const inviteKey = (id) => `site:transfer:${id}`;
const hash = (token) => createHash("sha256").update(token).digest("hex");

export async function exportSite(site) {
  const record = await pageRecord(site);
  if (isTemplateRecord(record)) return templatePage(site, record);
  if (record?.html) return record.html;
  return isTemplateSite(site) ? null : renderSite(site);
}

export async function setTransferInvite(site, recipient) {
  const token = recipient && randomBytes(32).toString("base64url");
  const invite = recipient ? JSON.stringify({ hash: hash(token), recipient, owner: site.owner }) : "";
  const saved = await redis().eval(`
    local raw = redis.call('GET', KEYS[1])
    if not raw or cjson.decode(raw).owner ~= ARGV[1] then return 0 end
    if ARGV[2] == '' then redis.call('DEL', KEYS[2])
    else redis.call('SET', KEYS[2], ARGV[2], 'EX', ARGV[3]) end
    return 1
  `, [`site:${site.id}`, inviteKey(site.id)], [site.owner, invite, INVITE_SECONDS]);
  return saved ? { token } : null;
}

export async function readTransferInvite(id, token, recipient) {
  if (!SITE_ID.test(id) || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const digest = hash(token);
  const invite = asObject(await redis().get(inviteKey(id)));
  if (invite?.hash !== digest || invite.recipient !== recipient) return null;
  const site = await getSite(id);
  return site?.owner === invite.owner ? { site, digest } : null;
}

export async function acceptTransfer({ site, digest }, recipient) {
  const moved = { ...site, owner: recipient, published: false, publishedAt: null, canUndo: false,
    domain: "", leadId: "", prospectId: null, updatedAt: new Date().toISOString() };
  delete moved.domainStatus;
  delete moved.domainToken;

  // Keep the site and its current page together, release the sender's hosting slot
  // and consume the invite as a single Redis operation.
  return redis().eval(`
    if redis.call('EXISTS', KEYS[5]) == 1 then return 'busy' end
    local raw = redis.call('GET', KEYS[1])
    local invitation = redis.call('GET', KEYS[2])
    if not raw or not invitation then return 'expired' end
    local site = cjson.decode(raw)
    local invite = cjson.decode(invitation)
    if site.owner ~= ARGV[1] or invite.owner ~= ARGV[1] or invite.recipient ~= ARGV[2] or invite.hash ~= ARGV[3] then
      return 'expired'
    end
    if (type(site.updatedAt) == 'string' and site.updatedAt or '') ~= ARGV[4] then return 'busy' end
    local prospectId = type(site.prospectId) == 'string' and site.prospectId or site.leadId
    if type(prospectId) == 'string' and prospectId ~= '' then
      local prospectRaw = redis.call('HGET', KEYS[7], prospectId)
      if prospectRaw then
        local prospect = cjson.decode(prospectRaw)
        if prospect.siteId == ARGV[5] then
          prospect.siteId = cjson.null
          redis.call('HSET', KEYS[7], prospectId, cjson.encode(prospect))
        end
      end
    end
    if type(site.domain) == 'string' and site.domain ~= '' and redis.call('GET', 'site:domain:' .. site.domain) == ARGV[5] then
      redis.call('DEL', 'site:domain:' .. site.domain)
    end
    redis.call('SET', KEYS[1], ARGV[6])
    redis.call('DEL', KEYS[2], KEYS[6])
    redis.call('SREM', KEYS[3], ARGV[5])
    redis.call('SADD', KEYS[4], ARGV[5])
    return 'accepted'
  `, [`site:${site.id}`, inviteKey(site.id), `saas:sites:${site.owner}`, `saas:sites:${recipient}`,
    `saas:aisite:${site.id}`, prevHtmlKey(site.id), `saas:prospects:${site.owner}`],
  [site.owner, recipient, digest, site.updatedAt || "", site.id, JSON.stringify(moved)]);
}
