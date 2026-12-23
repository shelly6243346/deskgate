window.DeskGateData = {
  storageKey: "deskgate_cockpit",
  defaultPolicies: {
    spendCap: 500,
    approveEmails: true,
    approveDeletes: true,
    approveExports: true,
    allowedDomains: ["bill.com", "shopify.com", "fedex.com", "salesforce.com"],
    blockedDomains: ["pastebin.com", "wetransfer.com"],
    killSwitch: false
  },
  queue: [
    {
      id: "act-20418",
      title: "Vendor Invoice Payout $1,420",
      app: "Bill.com",
      agent: "NOCA-Finance",
      domain: "bill.com",
      risk: "high",
      amount: 1420,
      status: "pending",
      summary: "Pay Northwind Packaging invoice INV-20418 from the operating account.",
      clickTarget: "Pay vendor",
      screenTitle: "Bill.com · Approve payment",
      screenRows: [
        ["Vendor", "Northwind Packaging"],
        ["Invoice", "INV-20418"],
        ["Amount", "$1,420.00"],
        ["Account", "Operating ••4412"]
      ],
      before: { status: "Scheduled", paidAmount: "$0.00", approver: "—" },
      after: { status: "Paid", paidAmount: "$1,420.00", approver: "Pending human" },
      policies: ["Spend cap $500 exceeded", "External payment requires approval", "Domain bill.com is allowed"]
    },
    {
      id: "act-48291",
      title: "Shopify Refund & Customer Email #48291",
      app: "Shopify",
      agent: "Skydive-Support",
      domain: "shopify.com",
      risk: "high",
      amount: 86.4,
      status: "pending",
      summary: "Issue a refund for order #48291 and send the customer a confirmation email.",
      clickTarget: "Refund and notify customer",
      screenTitle: "Shopify · Order #48291",
      screenRows: [
        ["Customer", "Maya Chen"],
        ["Order", "#48291"],
        ["Refund", "$86.40"],
        ["Email", "maya.chen@example.com"]
      ],
      before: { financialStatus: "Paid", fulfillment: "Delivered", lastEmail: "Shipping confirmation" },
      after: { financialStatus: "Refunded", fulfillment: "Delivered", lastEmail: "Refund confirmation" },
      policies: ["Customer email requires approval", "Refund is below spend cap", "Domain shopify.com is allowed"]
    },
    {
      id: "act-fdx-7731",
      title: "FedEx Carrier Claim Upload",
      app: "FedEx",
      agent: "DeskDive-Ops",
      domain: "fedex.com",
      risk: "medium",
      amount: 0,
      status: "pending",
      summary: "Upload photos and submit a damage claim for tracking 7731 4490 2218.",
      clickTarget: "Submit claim",
      screenTitle: "FedEx · File a claim",
      screenRows: [
        ["Tracking", "7731 4490 2218"],
        ["Claim type", "Damage"],
        ["Declared value", "$240.00"],
        ["Attachments", "3 photos"]
      ],
      before: { claimStatus: "Draft", documents: "0 uploaded", submitted: "No" },
      after: { claimStatus: "Submitted", documents: "3 uploaded", submitted: "Yes" },
      policies: ["External portal submit requires review", "No payment on this step", "Domain fedex.com is allowed"]
    },
    {
      id: "act-crm-340",
      title: "CRM Bulk Export 340 contacts",
      app: "Salesforce",
      agent: "Claude-Computer-Use",
      domain: "salesforce.com",
      risk: "high",
      amount: 0,
      status: "pending",
      summary: "Export 340 contacts from the Q4 renewals view to a CSV file.",
      clickTarget: "Export CSV",
      screenTitle: "Salesforce · Q4 renewals",
      screenRows: [
        ["View", "Q4 renewals"],
        ["Records", "340 contacts"],
        ["Fields", "Name, email, owner, ARR"],
        ["Destination", "Downloads/q4-renewals.csv"]
      ],
      before: { exportStatus: "Not started", file: "—", records: "340 in view" },
      after: { exportStatus: "Ready", file: "q4-renewals.csv", records: "340 exported" },
      policies: ["Sensitive export requires approval", "Contains customer emails", "Domain salesforce.com is allowed"]
    }
  ],
  runbooks: [
    {
      id: "rb-invoice",
      name: "Vendor invoice payout",
      owner: "Finance",
      agent: "NOCA-Finance",
      description: "Open Bill.com, match the invoice, and pause before paying the vendor.",
      steps: [
        { id: "s1", label: "Open Bill.com and sign in", kind: "navigate", domain: "bill.com" },
        { id: "s2", label: "Find invoice INV-20418", kind: "inspect", domain: "bill.com" },
        { id: "s3", label: "Review vendor bank details", kind: "inspect", domain: "bill.com" },
        { id: "s4", label: "Approval gate: Pay vendor $1,420.00", kind: "gate", domain: "bill.com", actionId: "act-20418" },
        { id: "s5", label: "Download payment confirmation", kind: "complete", domain: "bill.com" }
      ]
    },
    {
      id: "rb-refund",
      name: "Shopify refund and customer email",
      owner: "Support",
      agent: "Skydive-Support",
      description: "Locate the order, prepare the refund, and wait before emailing the customer.",
      steps: [
        { id: "s1", label: "Open Shopify admin", kind: "navigate", domain: "shopify.com" },
        { id: "s2", label: "Open order #48291", kind: "inspect", domain: "shopify.com" },
        { id: "s3", label: "Draft refund for $86.40", kind: "inspect", domain: "shopify.com" },
        { id: "s4", label: "Approval gate: Refund and notify customer", kind: "gate", domain: "shopify.com", actionId: "act-48291" },
        { id: "s5", label: "Confirm refund posted", kind: "complete", domain: "shopify.com" }
      ]
    },
    {
      id: "rb-fedex",
      name: "FedEx damage claim upload",
      owner: "Operations",
      agent: "DeskDive-Ops",
      description: "Collect claim evidence and pause before submitting the carrier claim.",
      steps: [
        { id: "s1", label: "Open FedEx claims portal", kind: "navigate", domain: "fedex.com" },
        { id: "s2", label: "Enter tracking 7731 4490 2218", kind: "inspect", domain: "fedex.com" },
        { id: "s3", label: "Attach damage photos", kind: "inspect", domain: "fedex.com" },
        { id: "s4", label: "Approval gate: Submit claim", kind: "gate", domain: "fedex.com", actionId: "act-fdx-7731" },
        { id: "s5", label: "Save claim number", kind: "complete", domain: "fedex.com" }
      ]
    },
    {
      id: "rb-crm",
      name: "CRM weekly contact export",
      owner: "Revenue Ops",
      agent: "Claude-Computer-Use",
      description: "Open the renewals view and pause before exporting customer contacts.",
      steps: [
        { id: "s1", label: "Open Salesforce", kind: "navigate", domain: "salesforce.com" },
        { id: "s2", label: "Open Q4 renewals view", kind: "inspect", domain: "salesforce.com" },
        { id: "s3", label: "Confirm 340 records in view", kind: "inspect", domain: "salesforce.com" },
        { id: "s4", label: "Approval gate: Export CSV", kind: "gate", domain: "salesforce.com", actionId: "act-crm-340" },
        { id: "s5", label: "Move file to Finance shared folder", kind: "complete", domain: "salesforce.com" }
      ]
    }
  ],
  audit: [
    {
      id: "aud-1001",
      time: "2026-12-23T14:02:11.000Z",
      actor: "NOCA-Finance",
      type: "agent_step",
      action: "Opened Bill.com payment queue",
      result: "ok",
      detail: "Sample seed event"
    },
    {
      id: "aud-1002",
      time: "2026-12-23T14:04:40.000Z",
      actor: "DeskGate policy",
      type: "policy",
      action: "Spend cap check on INV-20418",
      result: "gated",
      detail: "$1,420 exceeds autonomous cap"
    },
    {
      id: "aud-1003",
      time: "2026-12-22T18:21:09.000Z",
      actor: "Alex Rivera",
      type: "human",
      action: "Approved prior FedEx address correction",
      result: "approved",
      detail: "Sample historical decision"
    }
  ]
};
