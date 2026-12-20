// Priority engine for Be a Santa. Pure functions, no I/O — the same rules the website shows.
//
// Ranking:
//   1. Tier: homes with any unmet BASIC need (tier 1) always rank above homes with only
//      EXTRA needs left (tier 2). Homes with nothing left are not in the queue.
//   2. Inside a tier, a 0–100 score:
//        wait   up to 40  rounds missed since last gift (10 per round; never received = rounds so far + 1)
//                         A home that received in the last round gets 0 here, so others get a turn.
//        need   up to 20  unmet basic cost per child (₹2,000+ per child = 20)
//        kids   up to 10  number of children (50+ = 10)
//        urg    up to 15  self-rated urgency 1–5
//        evid   up to 5   photos/videos shared as evidence (4+ = 5)
//        heart  up to 10  Claude's 0–10 reading of the story and photos (5 until read)
//   3. Ties: older registration first.

const remaining = (n) => Math.max(0, (+n.cost || 0) - (+n.funded || 0));

function priority(org, roundsDone) {
  const needs = org.needs || [];
  const basic = needs.filter((n) => n.category === 'basic').reduce((a, n) => a + remaining(n), 0);
  const extra = needs.filter((n) => n.category !== 'basic').reduce((a, n) => a + remaining(n), 0);
  const tier = basic > 0 ? 1 : extra > 0 ? 2 : 3;
  const kids = Math.max(1, +org.children || 1);
  const missed = org.last_round == null ? roundsDone + 1 : roundsDone - org.last_round;
  const parts = {
    wait: Math.min(40, missed * 10),
    need: Math.min(20, basic / kids / 100),
    kids: Math.min(10, kids / 5),
    urg: ((+org.urgency || 3) - 1) * 3.75,
    evid: Math.min(5, (org.media_count || 0) * 1.25),
    heart: org.ai_score == null ? 5 : Math.max(0, Math.min(10, +org.ai_score)),
  };
  const score = Object.values(parts).reduce((a, b) => a + b, 0);
  return { tier, score: Math.round(score * 10) / 10, parts, basic, extra, missed };
}

function rank(orgs, roundsDone) {
  return orgs
    .map((org) => ({ org, ...priority(org, roundsDone) }))
    .filter((x) => x.tier < 3)
    .sort((a, b) => a.tier - b.tier || b.score - a.score || new Date(a.org.created_at) - new Date(b.org.created_at));
}

// Spend `amount` in two passes down the queue:
//   pass 1 — basic items of every home, in queue order (cheapest first inside a home so more items complete)
//   pass 2 — extra items, in queue order, only with what is left
// So no home's extras are paid while another queued home still lacks basics.
function allocate(orgs, roundsDone, amount) {
  let left = amount;
  const byOrg = new Map();
  const queue = rank(orgs, roundsDone);
  for (const cat of ['basic', 'extra']) {
    for (const { org } of queue) {
      if (left <= 0) break;
      const open = (org.needs || [])
        .filter((n) => (n.category === 'basic') === (cat === 'basic') && remaining(n) > 0)
        .sort((a, b) => remaining(a) - remaining(b));
      for (const n of open) {
        if (left <= 0) break;
        const give = Math.min(left, remaining(n));
        if (!byOrg.has(org.id)) byOrg.set(org.id, { org_id: org.id, org_name: org.name, paid: [], total: 0 });
        const g = byOrg.get(org.id);
        g.paid.push({ need_id: n.id, item: n.item, category: n.category, amount: give });
        g.total += give;
        left -= give;
      }
    }
  }
  return { plan: [...byOrg.values()], unspent: left };
}

module.exports = { priority, rank, allocate, remaining };
