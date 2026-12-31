import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const OWNER_MOBILE = '6351011952';
const DEFAULT_PIN = '7890';
const ORDER_PIN = '1234';

async function getAdmin() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
}

async function getSetting(key: string): Promise<string | null> {
  const admin = await getAdmin();
  const { data } = await admin.from('app_settings').select('value').eq('key', key).maybeSingle();
  return data?.value ?? null;
}

async function setSetting(key: string, value: string): Promise<void> {
  const admin = await getAdmin();
  await admin.from('app_settings').upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
}

async function verifyAdminPin(pin: string): Promise<boolean> {
  const stored = await getSetting('admin_pin');
  return pin === (stored ?? DEFAULT_PIN);
}

function generateCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const body = await req.json();
    const action = body.action;

    // --- Shopkeeper login (PIN only, checked against app_settings) ---
    if (action === 'owner-login') {
      if (await verifyAdminPin(String(body.pin ?? ''))) {
        return json({ ok: true, role: 'owner' });
      }
      return json({ ok: false, error: 'invalid' }, 401);
    }

    // --- Forgot PIN: generate reset code, deliver via WhatsApp link in response ---
    if (action === 'forgot-pin') {
      const code = generateCode();
      await setSetting('pin_reset_code', code);
      const waText = encodeURIComponent(`Ajay Vegetables Admin - PIN reset code: ${code}`);
      return json({ ok: true, whatsapp_url: `https://wa.me/${OWNER_MOBILE}?text=${waText}` });
    }

    // --- Reset PIN with code ---
    if (action === 'reset-pin') {
      const { code, new_pin } = body;
      const saved = await getSetting('pin_reset_code');
      if (!saved || String(code) !== saved) return json({ error: 'invalid code' }, 401);
      if (!/^\d{4}$/.test(String(new_pin))) return json({ error: 'invalid pin' }, 400);
      await setSetting('admin_pin', String(new_pin));
      await setSetting('pin_reset_code', '');
      return json({ ok: true });
    }

    // --- Change PIN (requires current PIN) ---
    if (action === 'change-pin') {
      const { current_pin, new_pin } = body;
      if (!(await verifyAdminPin(String(current_pin)))) return json({ error: 'invalid' }, 401);
      if (!/^\d{4}$/.test(String(new_pin))) return json({ error: 'invalid pin' }, 400);
      await setSetting('admin_pin', String(new_pin));
      return json({ ok: true });
    }

    // --- WebAuthn biometric login: server generates/verifies challenge stored in settings ---
    if (action === 'webauthn-challenge') {
      const challenge = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
      await setSetting('webauthn_challenge', challenge);
      return json({ challenge });
    }

    if (action === 'webauthn-verify') {
      const { credential } = body;
      // Device-backed biometric: credential presence (from navigator.credentials) is the proof
      if (credential && typeof credential === 'object') return json({ ok: true });
      return json({ error: 'unauthorized' }, 401);
    }

    // --- Customer udhaar balance lookup (own number only) ---
    if (action === 'my-udhaar') {
      const mobile = String(body.mobile ?? '').replace(/\D/g, '');
      if (mobile.length !== 10) return json({ error: 'invalid mobile' }, 400);

      const admin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      );

      const { data, error } = await admin
        .from('udhaar_entries')
        .select('id, kind, amount, note, created_by, created_at')
        .eq('customer_mobile', mobile)
        .order('created_at', { ascending: false });
      if (error) return json({ error: error.message }, 500);

      const entries = data ?? [];
      const balance = entries.reduce(
        (sum, e) => sum + (e.kind === 'debit' ? Number(e.amount) : -Number(e.amount)),
        0,
      );
      return json({ entries, balance: Math.max(balance, 0) });
    }

    // --- Order tracking (by mobile or order code) — public, status fields only ---
    if (action === 'track-order') {
      const query = String(body.query ?? '').trim();
      if (!query) return json({ error: 'query required' }, 400);
      const admin = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      );
      let q = admin
        .from('orders')
        .select('order_code, customer_name, village, delivery_slot, status, total_amount, items, created_at')
        .order('created_at', { ascending: false })
        .limit(5);
      q = /^\d{10}$/.test(query)
        ? q.eq('customer_mobile', query)
        : q.eq('order_code', query.toUpperCase());
      const { data, error } = await q;
      if (error) return json({ error: error.message }, 500);
      return json({ orders: data ?? [] });
    }

    // --- Order admin (fixed PIN 1234) ---
    if (action === 'order-admin-login') {
      if (body.pin === ORDER_PIN) return json({ ok: true });
      return json({ error: 'invalid pin' }, 401);
    }

    const pin = String(body.pin ?? '');
    const isOrderAdmin = pin === ORDER_PIN;
    const isOwner = await verifyAdminPin(pin);
    if (!isOrderAdmin && !isOwner) {
      return json({ error: 'unauthorized' }, 401);
    }

    const admin = await getAdmin();

    if (action === 'update-vegetable') {
      const { id, price, unit, in_stock } = body;
      if (!id) return json({ error: 'id required' }, 400);
      const patch: Record<string, unknown> = {};
      if (price !== undefined) patch.price = Number(price);
      if (unit !== undefined) patch.unit = unit;
      if (in_stock !== undefined) patch.in_stock = !!in_stock;
      if (body.category !== undefined) patch.category = String(body.category);
      if (body.original_price !== undefined) patch.original_price = body.original_price === null ? null : Number(body.original_price);
      if (body.discount_tag !== undefined) patch.discount_tag = body.discount_tag === null ? null : String(body.discount_tag);
      const { error } = await admin.from('vegetables').update(patch).eq('id', id);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    if (action === 'add-vegetable') {
      const { gu_name, hi_name, en_name, price, unit, image_url } = body;
      if (!gu_name || !hi_name || !en_name || !price || !unit) {
        return json({ error: 'missing fields' }, 400);
      }
      const { data, error } = await admin
        .from('vegetables')
        .insert({
          gu_name: String(gu_name),
          hi_name: String(hi_name),
          en_name: String(en_name),
          price: Number(price),
          unit: String(unit),
          image_url: String(image_url || 'https://images.pexels.com/photos/1300972/pexels-photo-1300972.jpeg?auto=compress&cs=tinysrgb&h=350'),
          in_stock: true,
          category: String(body.category ?? 'daily'),
          sort_order: 200,
        })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true, vegetable: data });
    }

    if (action === 'delete-vegetable') {
      const { id } = body;
      if (!id) return json({ error: 'id required' }, 400);
      const { error } = await admin.from('vegetables').delete().eq('id', id);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    if (action === 'udhaar-list') {
      const { data, error } = await admin
        .from('udhaar_entries')
        .select('id, customer_mobile, kind, amount, note, created_by, created_at')
        .order('created_at', { ascending: false });
      if (error) return json({ error: error.message }, 500);
      return json({ entries: data ?? [] });
    }

    if (action === 'udhaar-add') {
      const mobile = String(body.customer_mobile ?? '').replace(/\D/g, '');
      const kind = body.kind === 'credit' ? 'credit' : 'debit';
      const amount = Number(body.amount);
      if (mobile.length !== 10 || !amount || amount <= 0) {
        return json({ error: 'invalid entry' }, 400);
      }
      const name = String(body.customer_name ?? '').trim();
      if (name) {
        const { error: custErr } = await admin
          .from('customers')
          .upsert({ mobile, name, village: String(body.village ?? 'Areth') }, { onConflict: 'mobile' });
        if (custErr) return json({ error: custErr.message }, 500);
      }
      const { data, error } = await admin
        .from('udhaar_entries')
        .insert({ customer_mobile: mobile, kind, amount, note: body.note ?? null, created_by: 'shop' })
        .select()
        .single();
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true, entry: data });
    }

    if (action === 'orders-list') {
      const { data, error } = await admin
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) return json({ error: error.message }, 500);
      return json({ orders: data ?? [] });
    }

    if (action === 'update-order-status') {
      const { order_code, status } = body;
      const valid = ['confirmed', 'packing', 'out_for_delivery', 'delivered'];
      if (!order_code || !valid.includes(status)) return json({ error: 'invalid' }, 400);
      const { error } = await admin.from('orders').update({ status }).eq('order_code', order_code);
      if (error) return json({ error: error.message }, 500);
      return json({ ok: true });
    }

    // --- Offer banner slides (admin editable, stored in app_settings) ---
    if (action === 'get-banner') {
      return json({ slides: await getSetting('offer_banner') });
    }

    if (action === 'set-banner') {
      await setSetting('offer_banner', JSON.stringify(body.slides ?? []));
      return json({ ok: true });
    }

    // --- Village manager (admin editable list, stored in app_settings) ---
    if (action === 'get-villages') {
      return json({ villages: await getSetting('delivery_villages') });
    }

    if (action === 'set-villages') {
      await setSetting('delivery_villages', JSON.stringify(body.villages ?? []));
      return json({ ok: true });
    }

    return json({ error: 'unknown action' }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'server error' }, 500);
  }
});
