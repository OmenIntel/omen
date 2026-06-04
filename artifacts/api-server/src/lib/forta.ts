import { logger } from "./logger";

const FORTA_GRAPHQL_ENDPOINT = "https://api.forta.network/graphql";

interface FortaAlertRaw {
  hash: string;
  name: string;
  description: string | null;
  severity: string;
  protocol: string | null;
  addresses: string[];
  createdAt: string;
  metadata: string | null;
  source: {
    transactionHash: string | null;
    block: { number: number; timestamp: string } | null;
  } | null;
  labels: Array<{ label: string; confidence: number }> | null;
}

interface FortaAlert {
  alertId: string;
  name: string;
  description: string | null;
  severity: string;
  protocol: string | null;
  addresses: string[];
  createdAt: string;
  txHash: string | null;
  exploits: string[];
}

const ALERTS_QUERY = `
query GetAlerts($input: AlertsInput) {
  alerts(input: $input) {
    alerts {
      hash
      name
      description
      severity
      protocol
      addresses
      createdAt
      source {
        transactionHash
        block {
          number
          timestamp
        }
      }
      labels {
        label
        confidence
      }
    }
  }
}
`;

export async function getFortaAlerts(
  address?: string,
  limit = 20,
): Promise<FortaAlert[]> {
  try {
    const input: Record<string, unknown> = {
      first: limit,
      severities: ["CRITICAL", "HIGH", "MEDIUM", "LOW"],
    };

    if (address) {
      input.addresses = [address.toLowerCase()];
    }

    const response = await fetch(FORTA_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: ALERTS_QUERY,
        variables: { input },
      }),
    });

    if (!response.ok) {
      logger.warn({ status: response.status }, "Forta API request failed");
      return [];
    }

    const data = (await response.json()) as {
      data?: {
        alerts?: {
          alerts?: FortaAlertRaw[];
        };
      };
      errors?: Array<{ message: string }>;
    };

    if (data.errors) {
      logger.warn({ errors: data.errors }, "Forta API returned errors");
    }

    const alerts = data.data?.alerts?.alerts ?? [];

    return alerts.map((a) => ({
      alertId: a.hash,
      name: a.name,
      description: a.description ?? null,
      severity: a.severity,
      protocol: a.protocol ?? null,
      addresses: a.addresses ?? [],
      createdAt: a.createdAt,
      txHash: a.source?.transactionHash ?? null,
      exploits: (a.labels ?? [])
        .filter((l) => l.label.toLowerCase().includes("exploit") || l.confidence > 0.8)
        .map((l) => l.label),
    }));
  } catch (err) {
    logger.error({ err }, "Failed to fetch Forta alerts");
    return [];
  }
}

export function formatAlertsForAI(alerts: FortaAlert[]): string {
  if (alerts.length === 0) return "";
  return alerts
    .map(
      (a) =>
        `- [${a.severity}] ${a.name}: ${a.description ?? "No description"} (txHash: ${a.txHash ?? "N/A"})`,
    )
    .join("\n");
}
