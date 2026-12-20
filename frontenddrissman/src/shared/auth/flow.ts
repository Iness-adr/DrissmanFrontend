import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { LOGIN_FLOW_COOKIE, SESSION_COOKIE } from "@/shared/config";
import { COOKIE_OPTIONS } from "./cookies";
import { getAuthSetup } from "./provider";
import { isSameOrigin, safeNextPath } from "./request";

const flowSchema = z.object({ state: z.string().min(1), verifier: z.string().min(1), next: z.string() });

const random = () => randomBytes(32).toString("base64url");

function parseFlow(value: string | undefined) {
  try {
    return flowSchema.parse(JSON.parse(value ?? ""));
  } catch {
    return null;
  }
}

/** Démarre la connexion : garde `state` et le vérificateur PKCE, puis renvoie vers le Kernel. */
export function startLogin(request: NextRequest): NextResponse {
  const setup = getAuthSetup();
  if (!setup) return NextResponse.redirect(new URL("/login", request.url));

  const flow = { state: random(), verifier: random(), next: safeNextPath(request.nextUrl.searchParams.get("next")) };
  const response = NextResponse.redirect(
    setup.provider.authorizationUrl({
      redirectUri: new URL("/callback", setup.appBaseUrl).toString(),
      state: flow.state,
      codeChallenge: createHash("sha256").update(flow.verifier).digest("base64url")
    })
  );
  response.cookies.set(LOGIN_FLOW_COOKIE, JSON.stringify(flow), { ...COOKIE_OPTIONS, maxAge: 600 });
  return response;
}

/** Retour du Kernel : vérifie `state`, échange le code et pose le cookie de session. */
export async function handleCallback(request: NextRequest): Promise<NextResponse> {
  const setup = getAuthSetup();
  if (!setup) return NextResponse.redirect(new URL("/login", request.url));

  const flow = parseFlow(request.cookies.get(LOGIN_FLOW_COOKIE)?.value);
  const code = request.nextUrl.searchParams.get("code");
  const failure = () => {
    const response = NextResponse.redirect(new URL("/login?error=1", setup.appBaseUrl));
    response.cookies.set(LOGIN_FLOW_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
    return response;
  };
  if (!flow || !code || request.nextUrl.searchParams.get("state") !== flow.state) return failure();

  try {
    const token = await setup.provider.exchangeCode({
      code,
      redirectUri: new URL("/callback", setup.appBaseUrl).toString(),
      codeVerifier: flow.verifier
    });
    const response = NextResponse.redirect(new URL(safeNextPath(flow.next), setup.appBaseUrl));
    response.cookies.set(SESSION_COOKIE, token.accessToken, { ...COOKIE_OPTIONS, maxAge: token.expiresInSeconds });
    response.cookies.set(LOGIN_FLOW_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
    return response;
  } catch {
    // Rien n'est journalisé : la réponse du fournisseur peut contenir des données sensibles.
    return failure();
  }
}

/** Déconnexion (POST depuis nos pages) : efface la session puis prévient le Kernel. */
export function logout(request: NextRequest): NextResponse {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 });
  const setup = getAuthSetup();
  const home = new URL("/", setup?.appBaseUrl ?? request.url).toString();
  const response = NextResponse.redirect(setup?.provider.logoutUrl(home) ?? home, 303);
  response.cookies.set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
  return response;
}
