# Yeraly Abutalifuly — Single-Page Site (Vercel)

Static single-page B2B portfolio (`EN` default for US/Explee ads, `?lang=ru` for RU/KZ ads) + Vercel Serverless Function (`/api/lead`) that delivers leads directly to Telegram with UTM & Vercel Geo headers while keeping your bot token off the client.

## Deploy to Vercel (3 steps)

1. Open your Telegram bot and press `/start` (and optionally grab your numeric `chat_id` via `@userinfobot`).
2. Add Environment Variables in Vercel (or via CLI):
   ```bash
   cd ~/projects/yeraly-site
   vercel link
   vercel env add TG_BOT_TOKEN production
   vercel env add TG_CHAT_ID production
   ```
   *(If you previously pasted a bot token in chat/HTML, run `/revoke` in `@BotFather` first and paste the fresh token.)*
3. Deploy:
   ```bash
   vercel --prod
   ```

## Ad URLs
- **US / Explee / English ads:** `https://your-domain.com/`
- **RU / KZ ads:** `https://your-domain.com/?lang=ru`
- UTM tags (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) and visitor country/city (`x-vercel-ip-country` / `x-vercel-ip-city`) are automatically attached to every Telegram lead message.
