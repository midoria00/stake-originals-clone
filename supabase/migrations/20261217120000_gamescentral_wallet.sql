alter table public.wallet_transactions drop constraint wallet_transactions_origin_check;
alter table public.wallet_transactions add constraint wallet_transactions_origin_check
    check (origin in ('wallet', 'crash', 'plinko', 'mines', 'dino', 'dice', 'limbo', 'sports', 'casino', 'coupon', 'cashback', 'admin', 'system'));

create table public.gamescentral_events (
    user_id uuid not null references public.profiles(id) on delete cascade,
    event_id text not null,
    stake bigint not null,
    payout bigint not null,
    primary key (user_id, event_id)
);

alter table public.gamescentral_events enable row level security;
revoke all on public.gamescentral_events from public, anon, authenticated;
grant select, insert on public.gamescentral_events to service_role;

create function public.gamescentral_balance(p_user uuid) returns bigint
language sql stable set search_path = '' as $$
    select balance from public.wallets where user_id = p_user
$$;

revoke execute on function public.gamescentral_balance(uuid) from public, anon, authenticated;
grant execute on function public.gamescentral_balance(uuid) to service_role;

create function public.gamescentral_apply_event(
    p_user uuid, p_event text, p_stake bigint, p_payout bigint,
    p_origin text, p_direction text, p_round text, p_metadata jsonb
) returns jsonb
language plpgsql set search_path = '' as $$
declare
    w public.wallets;
    v_refund bigint;
    v_balance bigint;
begin
    select * into w from public.wallets where user_id = p_user for update;
    if not found then
        return jsonb_build_object('status', 0, 'msg', 'INVALID_USER', 'user_balance', 0);
    end if;

    if exists (select 1 from public.gamescentral_events where user_id = p_user and event_id = p_event) then
        return jsonb_build_object('status', 1, 'user_balance', w.balance / 100.0);
    end if;

    if p_direction in ('win', 'cancel') and p_round is not null then
        select stake into v_refund from public.gamescentral_events where user_id = p_user and event_id = p_round || ':bet';
        if not found or exists (
            select 1 from public.gamescentral_events where user_id = p_user and event_id in (p_round || ':win', p_round || ':cancel')
        ) then
            return jsonb_build_object('status', 0, 'msg', 'INVALID_ROUND', 'user_balance', w.balance / 100.0);
        end if;
        if p_direction = 'cancel' then
            p_payout := v_refund;
        end if;
    end if;

    if p_stake > w.balance then
        return jsonb_build_object('status', 0, 'msg', 'INSUFFICIENT_USER_FUNDS', 'user_balance', w.balance / 100.0);
    end if;
    insert into public.gamescentral_events values (p_user, p_event, p_stake, p_payout);
    if p_stake > 0 then
        perform public._post(p_user, 'bet', -p_stake, 0, p_origin, null, null, null, p_metadata);
    end if;
    if p_payout > 0 then
        perform public._post(p_user, case when p_direction = 'cancel' then 'refund' else 'win' end,
            p_payout, 0, p_origin, null, null, null, p_metadata);
    end if;
    v_balance := w.balance - p_stake + p_payout;
    return jsonb_build_object('status', 1, 'user_balance', v_balance / 100.0);
end $$;

revoke execute on function public.gamescentral_apply_event(uuid, text, bigint, bigint, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.gamescentral_apply_event(uuid, text, bigint, bigint, text, text, text, jsonb) to service_role;
