/**
 * Vercel Serverless Function: POST /api/lead
 * Forwards website project inquiries securely to Telegram Bot API.
 *
 * Required Vercel Environment Variables:
 *   TG_BOT_TOKEN  — Telegram bot token from @BotFather
 *   TG_CHAT_ID    — Your numeric Telegram chat_id (optional if you sent /start to the bot)
 */

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function clip(str, max) {
  const s = String(str || '').trim();
  return s.length > max ? s.slice(0, max) + '…' : s;
}

async function resolveChatId(token, configuredChatId) {
  if (configuredChatId && String(configuredChatId).trim()) {
    return String(configuredChatId).trim();
  }
  const resp = await fetch(`https://api.telegram.org/bot${token}/getUpdates`);
  const data = await resp.json();
  if (!data || !data.ok || !Array.isArray(data.result)) return '';
  for (let i = data.result.length - 1; i >= 0; i -= 1) {
    const u = data.result[i];
    const msg = u.message || u.edited_message || u.channel_post || (u.callback_query && u.callback_query.message);
    if (msg && msg.chat && msg.chat.id) {
      return String(msg.chat.id);
    }
  }
  return '';
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const token = (process.env.TG_BOT_TOKEN || '').trim();
  if (!token) {
    return res.status(500).json({ ok: false, error: 'TG_BOT_TOKEN is not configured on the server' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
    }
  }
  body = body || {};

  // Silent honeypot trap for automated spam bots
  if (body.website && String(body.website).trim().length > 0) {
    return res.status(200).json({ ok: true });
  }

  const contact = clip(body.contact, 200);
  const message = clip(body.message, 2500);
  const name = clip(body.name, 160);
  const context = clip(body.context, 200);
  const source = clip(body.source || 'Website', 60);
  const lang = clip(body.lang || 'en', 10).toUpperCase();
  const utm = clip(body.utm, 300);
  const referrer = clip(body.referrer, 300);

  if (!contact || !message) {
    return res.status(400).json({ ok: false, error: 'Contact and message are required' });
  }

  try {
    const chatId = await resolveChatId(token, process.env.TG_CHAT_ID);
    if (!chatId) {
      return res.status(503).json({
        ok: false,
        error: 'TG_CHAT_ID not configured yet — send /start to your Telegram bot or set TG_CHAT_ID in Vercel env'
      });
    }

    const country = req.headers['x-vercel-ip-country'] || '';
    const cityRaw = req.headers['x-vercel-ip-city'] || '';
    let city = '';
    try {
      city = cityRaw ? decodeURIComponent(String(cityRaw)) : '';
    } catch {
      city = String(cityRaw);
    }
    const geo = [country, city].filter(Boolean).join(' · ');

    const lines = [
      '<b>NEW PROJECT LEAD</b>',
      '',
      `<b>Contact:</b> ${escapeHtml(contact)}`
    ];
    if (name) lines.push(`<b>Name / Co:</b> ${escapeHtml(name)}`);
    if (context) lines.push(`<b>Project ref:</b> ${escapeHtml(context)}`);
    lines.push('', '<b>Task:</b>', escapeHtml(message), '');
    lines.push(`<i>Source: ${escapeHtml(source)} · Lang: ${escapeHtml(lang)}${geo ? ' · Geo: ' + escapeHtml(geo) : ''}</i>`);
    if (utm) lines.push(`<i>UTM: ${escapeHtml(utm)}</i>`);
    if (referrer) lines.push(`<i>Ref: ${escapeHtml(referrer)}</i>`);

    const tgResp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    const tgData = await tgResp.json();
    if (!tgResp.ok || !tgData.ok) {
      return res.status(502).json({ ok: false, error: 'Telegram API rejected the message' });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Internal server error' });
  }
};
