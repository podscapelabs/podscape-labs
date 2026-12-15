-- Preserve stable retailer product identity in both valuation views.
create or replace view public.market_price_summary with (security_invoker=true) as
 WITH latest AS (
         SELECT DISTINCT ON (COALESCE(s.canonical_seller_key, s.vendor_key), s.country, s.currency, o.species_id,
                CASE
                    WHEN ((o.listing_url ~* '^https://(www\.)?(springtails\.us|smug-bug\.com)/'::text) AND (o.listing_url ~ '-p[0-9]+([/?#]|$)'::text)) THEN regexp_replace(o.listing_url, '^.*-p([0-9]+)([/?#].*)?$'::text, 'product:\1'::text)
                    ELSE o.listing_url
                END, o.quantity) COALESCE(s.canonical_seller_key, s.vendor_key) AS vendor_key,
            s.country,
            s.currency,
            o.id,
            o.source_id,
            o.species_id,
            o.listing_url,
            o.price,
            o.quantity,
            o.observed_at,
            o.available,
            o.verified,
            o.retail,
            o.excluded_at,
            o.exclusion_reason
           FROM (market_observations o
             JOIN market_sources s ON ((s.id = o.source_id)))
          WHERE (s.approved AND ((o.observed_at >= (now() - '30 days'::interval)) AND (o.observed_at <= now())))
          ORDER BY COALESCE(s.canonical_seller_key, s.vendor_key), s.country, s.currency, o.species_id,
                CASE
                    WHEN ((o.listing_url ~* '^https://(www\.)?(springtails\.us|smug-bug\.com)/'::text) AND (o.listing_url ~ '-p[0-9]+([/?#]|$)'::text)) THEN regexp_replace(o.listing_url, '^.*-p([0-9]+)([/?#].*)?$'::text, 'product:\1'::text)
                    ELSE o.listing_url
                END, o.quantity, o.observed_at DESC, o.id
        ), valid AS (
         SELECT latest.vendor_key,
            latest.country,
            latest.currency,
            latest.id,
            latest.source_id,
            latest.species_id,
            latest.listing_url,
            latest.price,
            latest.quantity,
            latest.observed_at,
            latest.available,
            latest.verified,
            latest.retail,
            latest.excluded_at,
            latest.exclusion_reason
           FROM latest
          WHERE (latest.available AND latest.verified AND latest.retail AND (latest.excluded_at IS NULL))
        ), vendor AS (
         SELECT valid.species_id,
            valid.country,
            valid.currency,
            valid.quantity,
            valid.vendor_key,
            avg(valid.price) AS seller_average,
            count(*) AS listings,
            min(valid.price) AS low,
            max(valid.price) AS high,
            max(valid.observed_at) AS last_observed
           FROM valid
          GROUP BY valid.species_id, valid.country, valid.currency, valid.quantity, valid.vendor_key
        )
 SELECT species_id,
    country,
    currency,
    quantity,
    round(avg(seller_average), 2) AS average,
    round((percentile_cont((0.5)::double precision) WITHIN GROUP (ORDER BY ((seller_average)::double precision)))::numeric, 2) AS median,
    min(low) AS minimum,
    max(high) AS maximum,
    (sum(listings))::integer AS listings,
    (count(*))::integer AS vendors,
    max(last_observed) AS last_observed,
        CASE
            WHEN ((sum(listings) >= (10)::numeric) AND (count(*) >= 5)) THEN 'high'::text
            WHEN ((sum(listings) >= (5)::numeric) AND (count(*) >= 3)) THEN 'moderate'::text
            ELSE 'low'::text
        END AS confidence
   FROM vendor
  GROUP BY species_id, country, currency, quantity;

create or replace view public.market_unit_summary with (security_invoker=true) as
 WITH latest AS (
         SELECT DISTINCT ON (COALESCE(s.canonical_seller_key, s.vendor_key), s.country, s.currency, o.species_id,
                CASE
                    WHEN ((o.listing_url ~* '^https://(www\.)?(springtails\.us|smug-bug\.com)/'::text) AND (o.listing_url ~ '-p[0-9]+([/?#]|$)'::text)) THEN regexp_replace(o.listing_url, '^.*-p([0-9]+)([/?#].*)?$'::text, 'product:\1'::text)
                    ELSE o.listing_url
                END, o.quantity) COALESCE(s.canonical_seller_key, s.vendor_key) AS vendor_key,
            s.country,
            s.currency,
            o.species_id,
            o.price,
            o.quantity,
            o.available,
            o.verified,
            o.retail,
            o.excluded_at
           FROM (market_observations o
             JOIN market_sources s ON ((s.id = o.source_id)))
          WHERE (s.approved AND ((o.observed_at >= (now() - '30 days'::interval)) AND (o.observed_at <= now())))
          ORDER BY COALESCE(s.canonical_seller_key, s.vendor_key), s.country, s.currency, o.species_id,
                CASE
                    WHEN ((o.listing_url ~* '^https://(www\.)?(springtails\.us|smug-bug\.com)/'::text) AND (o.listing_url ~ '-p[0-9]+([/?#]|$)'::text)) THEN regexp_replace(o.listing_url, '^.*-p([0-9]+)([/?#].*)?$'::text, 'product:\1'::text)
                    ELSE o.listing_url
                END, o.quantity, o.observed_at DESC, o.id
        ), sellers AS (
         SELECT latest.species_id,
            latest.country,
            latest.currency,
            latest.vendor_key,
            count(*) AS listings,
            avg((latest.price / (latest.quantity)::numeric)) AS unit_price
           FROM latest
          WHERE (latest.available AND latest.verified AND latest.retail AND (latest.excluded_at IS NULL))
          GROUP BY latest.species_id, latest.country, latest.currency, latest.vendor_key
        )
 SELECT species_id,
    country,
    currency,
    (avg(unit_price))::double precision AS unit_price,
    (count(*))::integer AS vendors,
    (sum(listings))::integer AS listings
   FROM sellers
  GROUP BY species_id, country, currency;
