-- Sitio público del negocio: cada negocio tiene un slug (gym-devfest) para encontrarlo sin sesión.

ALTER TABLE "businesses" ADD COLUMN "slug" TEXT;

-- Negocios que ya existen: el slug sale del nombre ("Gym DevFest" → "gym-devfest").
UPDATE "businesses"
SET "slug" = trim(BOTH '-' FROM regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g'));

ALTER TABLE "businesses" ALTER COLUMN "slug" SET NOT NULL;
ALTER TABLE "businesses" ADD CONSTRAINT "businesses_slug_format"
  CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
CREATE UNIQUE INDEX "businesses_slug_key" ON "businesses"("slug");

-- La tabla businesses tiene RLS: sin sesión no se ve ningún negocio.
-- Única puerta para el sitio público, igual que el login: una función que devuelve
-- solo el id y el nombre del negocio con ese slug, nada más.
CREATE FUNCTION public_find_business_by_slug(p_slug text)
RETURNS TABLE (id uuid, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT b.id, b.name
  FROM public.businesses b
  WHERE b.slug = p_slug
$$;

REVOKE ALL ON FUNCTION public_find_business_by_slug(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public_find_business_by_slug(text) TO mensualia_app;
