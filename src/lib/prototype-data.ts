import type { TablesInsert } from "@/integrations/supabase/types";

export const PROTOTYPE_CATEGORIES = [
  "Artificial Intelligence",
  "Machine Learning",
  "Data Analytics",
  "Web Applications",
  "SaaS Applications",
  "Business Tools",
  "E-commerce",
  "Automation",
] as const;

export type PrototypeCategory = (typeof PROTOTYPE_CATEGORIES)[number];
export type TicketStatus = "open" | "pending" | "resolved";
export type PrototypeMessage = { role: "customer" | "agent"; body: string; at: string };
export type PrototypeConversation = {
  id: string;
  customer: string;
  email: string;
  subject: string;
  channel: string;
  messages: PrototypeMessage[];
};
export type PrototypeTicket = {
  id: string;
  subject: string;
  customer: string;
  priority: "low" | "normal" | "high";
  status: TicketStatus;
};
export type PrototypeContent = {
  template: string;
  requirements: string;
  features: string[];
  conversations: PrototypeConversation[];
  tickets: PrototypeTicket[];
};

const TEMPLATE_FEATURES: Record<string, string[]> = {
  "support-desk": ["Conversation inbox", "Customer request search", "Support ticket status", "Reply suggestions"],
  "business-dashboard": ["Operations overview", "KPI summaries", "Category analysis", "Recent activity"],
  "commerce-store": ["Product discovery", "Product details", "Cart workflow", "Order support"],
  "blank-workspace": ["Product overview", "Requirements", "Workspace settings", "Next steps"],
};

const SUPPORT_CONVERSATIONS: PrototypeConversation[] = [
  {
    id: "sample-conversation-1",
    customer: "Maya Chen",
    email: "maya@example.test",
    subject: "Order status update",
    channel: "Email",
    messages: [
      { role: "customer", body: "Could you check when my order will arrive?", at: "10:42" },
      { role: "agent", body: "I can help check that. Please share your order number.", at: "10:43" },
    ],
  },
  {
    id: "sample-conversation-2",
    customer: "Jordan Rivera",
    email: "jordan@example.test",
    subject: "Update account email",
    channel: "Chat",
    messages: [
      { role: "customer", body: "I need to change the email on my account.", at: "09:18" },
      { role: "agent", body: "I can guide you through the account settings.", at: "09:20" },
    ],
  },
  {
    id: "sample-conversation-3",
    customer: "Avery Patel",
    email: "avery@example.test",
    subject: "Refund request",
    channel: "Web",
    messages: [
      { role: "customer", body: "How do I request a refund?", at: "Yesterday" },
    ],
  },
];

const SUPPORT_TICKETS: PrototypeTicket[] = [
  { id: "S-1042", subject: "Order status update", customer: "Maya Chen", priority: "normal", status: "open" },
  { id: "S-1041", subject: "Update account email", customer: "Jordan Rivera", priority: "low", status: "pending" },
  { id: "S-1040", subject: "Refund request", customer: "Avery Patel", priority: "high", status: "open" },
  { id: "S-1039", subject: "Product setup question", customer: "Sam Kim", priority: "normal", status: "resolved" },
];

export function makePrototypeContent(template: string, requirements = ""): PrototypeContent {
  const supportTemplate = template === "support-desk";
  return {
    template,
    requirements,
    features: [...(TEMPLATE_FEATURES[template] ?? TEMPLATE_FEATURES["blank-workspace"] ?? [])],
    conversations: supportTemplate ? structuredClone(SUPPORT_CONVERSATIONS) : [],
    tickets: supportTemplate ? structuredClone(SUPPORT_TICKETS) : [],
  };
}

export function makeDemoPrototype(userId: string): TablesInsert<"prototypes"> {
  return {
    user_id: userId,
    prototype_name: "AI Customer Support Assistant",
    description:
      "An AI-powered customer support workspace for incoming questions, conversation review, and support-ticket management.",
    category: "Artificial Intelligence",
    status: "active",
    is_demo: true,
    configuration: { template: "support-desk", mode: "demonstration" },
    generated_content: makePrototypeContent("support-desk"),
  };
}

export function makeNewPrototypeContent(template: string, requirements: string): PrototypeContent {
  return makePrototypeContent(template, requirements);
}

export function demoReply(message: string): string {
  const text = message.toLowerCase();
  if (/refund|return|cancel/.test(text))
    return "Demonstration suggestion: review the order details and the customer's refund policy before confirming next steps.";
  if (/order|delivery|shipping|track/.test(text))
    return "Demonstration suggestion: ask for the order number, then check the latest delivery status in the order system.";
  if (/account|email|password|login/.test(text))
    return "Demonstration suggestion: verify the customer's identity, then guide them to the relevant account settings.";
  return "Demonstration suggestion: acknowledge the question, confirm any missing details, and review the relevant account record before replying.";
}