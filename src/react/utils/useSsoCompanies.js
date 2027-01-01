/*
 * Company selector of the single login (app-community#2331, contract in api-auth
 * docs/technical/sso-model-and-token.md, "Contrato do front (ui-people, SSO 3/5)"):
 * - the list is GET /sso/companies (every tenant of the person), not companies/my of one tenant;
 * - switching currentCompany goes through switchSsoCompany (token, tenant and API move together);
 * - mainCompany is the `main` of the accessed domain and never changes with the selection.
 * Legacy sessions get `enabled: false` and the selector keeps its local behaviour.
 */
import {useCallback, useEffect, useMemo, useState} from 'react';
import {Platform} from 'react-native';
import {
  createSsoClient,
  getFreshSessionToken,
  isSsoSession,
  readSession,
  switchSsoCompany,
} from '@controleonline/ui-common/src/utils/ssoSession';

const text = value => String(value ?? '').trim();
const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

export const ssoCompanyKey = (tenant, companyId) => `${text(tenant)}#${Number(companyId)}`;

// One selector row per company the person can operate, in any tenant.
export const toSsoCompanyOption = (entry, current) => {
  const companyId = Number(entry?.company_id);
  const tenant = text(entry?.tenant);
  if (!tenant || !Number.isFinite(companyId) || companyId <= 0) return null;
  const key = ssoCompanyKey(tenant, companyId);
  return {
    id: key,
    key,
    sso: true,
    tenant,
    companyId,
    name: text(entry?.name) || key,
    alias: text(entry?.name) || key,
    domain: text(entry?.domains?.[0]?.domain),
    current: !!current && key === ssoCompanyKey(current.tenant, current.company),
  };
};

// Tenant that served this app (mainCompany). Another tenant in the selection moves the API calls there.
export const resolveAccessedTenant = (answer, session) =>
  text(answer?.main?.tenant) || (session?.sso?.app_domain ? '' : text(session?.sso?.tenant));

export const useSsoCompanies = () => {
  const session = readSession();
  const enabled = isSsoSession(session);
  const [state, setState] = useState({companies: [], accessedTenant: ''});

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    (async () => {
      try {
        const token = await getFreshSessionToken();
        const latest = readSession();
        const client = createSsoClient({authUrl: latest?.sso?.auth_url});
        const answer = await client.companies(token, isWeb ? window.location.host : '');
        if (!alive || !answer.ok) return;
        const current = answer.data.current || {tenant: latest?.sso?.tenant, company: latest?.sso?.company};
        setState({
          companies: (answer.data.companies || []).map(entry => toSsoCompanyOption(entry, current)).filter(Boolean),
          accessedTenant: resolveAccessedTenant(answer.data, latest),
        });
      } catch {
        // offline: the selector keeps the local list until the next mount
      }
    })();
    return () => {
      alive = false;
    };
  }, [enabled]);

  // Same tenant + company already loaded locally: plain setCurrentCompany. Another tenant: the stores
  // were loaded from the previous tenant's API, so the page reloads with the new token/App-Domain/API.
  const select = useCallback(
    async (option, {localCompanies = [], setCurrentCompany} = {}) => {
      const result = await switchSsoCompany({
        tenant: option.tenant,
        company: option.companyId,
        accessedTenant: state.accessedTenant || undefined,
      });
      if (!result.ok) return false;
      const sameTenant = !state.accessedTenant || option.tenant === state.accessedTenant;
      const local = sameTenant && localCompanies.find(item => Number(item?.id) === option.companyId);
      if (local && setCurrentCompany) {
        setCurrentCompany(local);
        setState(previous => ({
          ...previous,
          companies: previous.companies.map(item => ({...item, current: item.key === option.key})),
        }));
      } else if (isWeb) {
        window.location.reload();
      }
      return true;
    },
    [state.accessedTenant],
  );

  const selected = useMemo(() => state.companies.find(item => item.current) || null, [state.companies]);

  return {enabled: enabled && state.companies.length > 0, companies: state.companies, selected, select};
};
