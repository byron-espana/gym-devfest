-- Endurecimiento del multi-tenant (revisión de feature/members).

-- 1. El documento es único por tipo: un pasaporte numérico puede coincidir con una cédula.
DROP INDEX "members_business_id_document_id_key";
CREATE UNIQUE INDEX "members_business_id_document_type_document_id_key"
  ON "members"("business_id", "document_type", "document_id");

-- 2. Sin permisos automáticos para tablas futuras: cada migración da permisos
--    tabla por tabla y activa su RLS. Si se olvida, la tabla falla cerrada.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE SELECT, INSERT, UPDATE ON TABLES FROM mensualia_app;

-- 3. En una conexión reutilizada del pool, current_setting devuelve '' (no NULL)
--    y ''::uuid lanza un error. NULLIF lo convierte en NULL: la política no deja ver nada.
DROP POLICY tenant_isolation ON members;
CREATE POLICY tenant_isolation ON members
  USING (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid);

-- 4. Usuarios y negocios también quedan aislados por negocio.
--    ENABLE sin FORCE: el dueño de la tabla (y la función de login) no queda sujeto al RLS.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON users
  USING (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid);

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON businesses
  USING (id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid);

-- 5. El login necesita buscar un correo entre todos los negocios.
--    Única puerta: una función que corre con los permisos del dueño y devuelve solo ese usuario.
CREATE FUNCTION auth_find_user_by_email(p_email text)
RETURNS TABLE (id uuid, business_id uuid, role "Role", password_hash text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT u.id, u.business_id, u.role, u.password_hash
  FROM public.users u
  WHERE u.email = p_email
$$;

REVOKE ALL ON FUNCTION auth_find_user_by_email(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auth_find_user_by_email(text) TO mensualia_app;
