export interface OIDCConfig {
  domain: string;
  clientId: string;
  clientSecret: string;
  audience: string;
  appType: "spa" | "regular_web" | "machine_to_machine";
}

export interface FlowStep {
  id: string;
  title: string;
  status: "pending" | "active" | "complete" | "error";
  request?: HttpRequestInfo;
  response?: HttpResponseInfo;
  error?: string;
}

export interface HttpRequestInfo {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
}

export interface HttpResponseInfo {
  status: number;
  headers?: Record<string, string>;
  body: string;
}

export interface DecodedJWT {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  raw: string;
}
