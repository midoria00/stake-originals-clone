create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
    wanted text := lower(coalesce(meta ->> 'username', ''));
    uname text;
    fname text := btrim(coalesce(meta ->> 'full_name', ''));
begin
    if wanted !~ '^[a-z0-9_]{3,20}$' then
        wanted := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
    end if;
    uname := wanted;
    -- Keep sign-up working when the requested username has already been taken.
    if exists (select 1 from public.profiles where username = uname) then
        uname := left(wanted, 15) || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
    end if;
    if char_length(fname) < 2 or char_length(fname) > 80 then
        fname := 'Jogador 123bet';
    end if;

    insert into public.profiles (id, username, full_name, terms_version, terms_accepted_at, privacy_version, privacy_accepted_at)
    values (
        new.id, uname, fname,
        nullif(meta ->> 'terms_version', ''), case when meta ? 'terms_version' then now() end,
        nullif(meta ->> 'privacy_version', ''), case when meta ? 'privacy_version' then now() end
    );
    insert into public.user_settings (user_id) values (new.id);
    insert into public.wallets (user_id, balance, promo_balance) values (new.id, 0, 0);
    insert into public.audit_logs (actor_id, actor_role, action, target_user_id, target_type, target_id)
    values (new.id, 'user', 'account.created', new.id, 'profile', new.id::text);
    return new;
end $$;
