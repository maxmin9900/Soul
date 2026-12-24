import { API_VERSION } from "./version";

/**
 * Hand-written OpenAPI 3.1 document served at GET /v1/openapi.json.
 * Update it in the same commit as any route change — it is the contract
 * integrators read.
 */

const errorResponse = (description: string) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

const commonErrors = {
  "400": errorResponse("Malformed request (bad pagination, unparsable JSON)."),
  "401": errorResponse("Missing, invalid or expired credentials."),
  "403": errorResponse("Authenticated but not permitted (includes department scoping)."),
  "404": errorResponse("Resource not found."),
  "409": errorResponse("Conflicts with the current state (duplicate application, unpublished job)."),
  "422": errorResponse("Request body or query failed validation."),
  "429": errorResponse("Rate limit exceeded."),
  "500": errorResponse("Unexpected server error."),
};

const item = (schema: string, description: string) => ({
  description,
  content: { "application/json": { schema: { type: "object", properties: { data: { $ref: `#/components/schemas/${schema}` } } } } },
});

const list = (schema: string, description: string) => ({
  description,
  content: {
    "application/json": {
      schema: {
        type: "object",
        properties: {
          data: { type: "array", items: { $ref: `#/components/schemas/${schema}` } },
          page: { type: "integer" },
          pageSize: { type: "integer" },
          total: { type: "integer" },
        },
      },
    },
  },
});

const pagingParams = [
  { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
  { name: "pageSize", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 25 } },
];

const bilingual = {
  type: "object",
  description: "Every human-readable name is stored in both languages.",
  properties: { fa: { type: "string" }, en: { type: "string" } },
};

export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Soul API",
    version: API_VERSION,
    description:
      "Read and write access to the Soul HCM platform: the organization chart, the five-stage hiring pipeline, and inbound applications from job portals. Enforces the same permission matrix and business rules as the web app.",
  },
  servers: [{ url: "/", description: "This deployment" }],
  security: [{ bearerAuth: [] }],
  tags: [
    { name: "Auth" },
    { name: "Organization" },
    { name: "Talent Acquisition" },
    { name: "Candidates" },
    { name: "Reports" },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Auth"],
        security: [],
        summary: "Liveness and database probe.",
        responses: { "200": { description: "Service is up." } },
      },
    },
    "/v1/auth/login": {
      post: {
        tags: ["Auth"],
        security: [],
        summary: "Exchange credentials for a bearer token (HS256, 12h).",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: { email: { type: "string", format: "email" }, password: { type: "string" } },
              },
            },
          },
        },
        responses: { "200": { description: "Token issued." }, ...commonErrors },
      },
    },

    "/v1/departments": {
      get: {
        tags: ["Organization"],
        summary: "Departments, each carrying its head position and teams.",
        description: "The head and lead positions are nested inside their node rather than returned as separate children.",
        responses: { "200": list("Department", "Departments."), ...commonErrors },
      },
    },
    "/v1/departments/{id}": {
      get: {
        tags: ["Organization"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": item("Department", "One department."), ...commonErrors },
      },
    },
    "/v1/teams": {
      get: {
        tags: ["Organization"],
        parameters: [{ name: "departmentId", in: "query", schema: { type: "string" } }],
        responses: { "200": list("Team", "Teams."), ...commonErrors },
      },
    },
    "/v1/positions": {
      get: {
        tags: ["Organization"],
        parameters: [
          { name: "status", in: "query", schema: { type: "string", enum: ["VACANT", "HIRING", "FILLED"] } },
          { name: "kind", in: "query", schema: { type: "string", enum: ["CEO", "DEPT_HEAD", "TEAM_LEAD", "MEMBER"] } },
          { name: "teamId", in: "query", schema: { type: "string" } },
          { name: "q", in: "query", schema: { type: "string" } },
          ...pagingParams,
        ],
        responses: { "200": list("Position", "Positions."), ...commonErrors },
      },
    },
    "/v1/positions/{id}": {
      get: {
        tags: ["Organization"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": item("Position", "One position."), ...commonErrors },
      },
    },
    "/v1/employees": {
      get: {
        tags: ["Organization"],
        parameters: [
          { name: "q", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["ACTIVE", "OFFBOARDING", "SETTLED"] } },
          ...pagingParams,
        ],
        responses: { "200": list("Employee", "Employees."), ...commonErrors },
      },
    },
    "/v1/employees/{id}": {
      get: {
        tags: ["Organization"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": item("Employee", "One employee."), ...commonErrors },
      },
    },

    "/v1/hiring-requests": {
      get: {
        tags: ["Talent Acquisition"],
        summary: "Hiring requests, each carrying its current stage (1–5).",
        parameters: [
          { name: "stage", in: "query", schema: { type: "integer", minimum: 1, maximum: 5 } },
          { name: "status", in: "query", schema: { type: "string", enum: ["PENDING", "APPROVED", "REJECTED", "CANCELLED", "LOCKED", "CLOSED"] } },
          { name: "departmentId", in: "query", schema: { type: "string" } },
          ...pagingParams,
        ],
        responses: { "200": list("HiringRequest", "Hiring requests."), ...commonErrors },
      },
    },
    "/v1/hiring-requests/{id}": {
      get: {
        tags: ["Talent Acquisition"],
        summary: "One request with its approvals, job description, candidates, interviews and offer.",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" }, description: "Request id or code (HR-024)." }],
        responses: { "200": item("HiringRequestDetail", "One hiring request."), ...commonErrors },
      },
    },
    "/v1/hiring-requests/{id}/activity": {
      get: {
        tags: ["Talent Acquisition"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Chronological activity for the request." }, ...commonErrors },
      },
    },
    "/v1/interviews": {
      get: {
        tags: ["Talent Acquisition"],
        parameters: [
          { name: "candidateId", in: "query", schema: { type: "string" } },
          { name: "requestId", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string", enum: ["SCHEDULED", "COMPLETED", "CANCELLED"] } },
          ...pagingParams,
        ],
        responses: { "200": list("Interview", "Interviews."), ...commonErrors },
      },
    },
    "/v1/offers": {
      get: { tags: ["Talent Acquisition"], responses: { "200": { description: "Offers." }, ...commonErrors } },
    },
    "/v1/channels": {
      get: {
        tags: ["Talent Acquisition"],
        summary: "Publishing channels and whether each is connected.",
        responses: { "200": { description: "Channels." }, ...commonErrors },
      },
    },
    "/v1/jobs": {
      get: {
        tags: ["Talent Acquisition"],
        summary: "Published job descriptions — what a careers page or portal renders.",
        responses: { "200": { description: "Published jobs." }, ...commonErrors },
      },
    },

    "/v1/candidates": {
      get: {
        tags: ["Candidates"],
        parameters: [
          { name: "requestId", in: "query", schema: { type: "string" } },
          { name: "status", in: "query", schema: { type: "string" } },
          { name: "minScore", in: "query", schema: { type: "integer", minimum: 0, maximum: 100 } },
          { name: "source", in: "query", schema: { type: "string" } },
          { name: "includeHidden", in: "query", schema: { type: "boolean" }, description: "Rejected candidates are hidden by default." },
          ...pagingParams,
        ],
        responses: { "200": list("Candidate", "Candidates, highest AI score first."), ...commonErrors },
      },
      post: {
        tags: ["Candidates"],
        summary: "Inbound application from a job portal, careers page or referral.",
        description:
          "The job must be published. The résumé is scored against the job description before any human sees it, and a candidate may only enter a given position's pipeline once.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "resumeText"],
                properties: {
                  requestId: { type: "string", description: "Either this or positionId." },
                  positionId: { type: "string" },
                  name: { type: "string" },
                  nameEn: { type: "string" },
                  email: { type: "string", format: "email" },
                  phone: { type: "string" },
                  source: { type: "string", description: "jobvision | jobinja | irantalent | eestekhdam | internal | referral" },
                  resumeText: { type: "string", minLength: 30 },
                },
              },
            },
          },
        },
        responses: { "201": item("Candidate", "Candidate created and scored."), ...commonErrors },
      },
    },
    "/v1/candidates/{id}": {
      get: {
        tags: ["Candidates"],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": item("Candidate", "One candidate with their timeline."), ...commonErrors },
      },
    },
    "/v1/candidates/{id}/decision": {
      patch: {
        tags: ["Candidates"],
        summary: "Select or reject. Rejected candidates are hidden, never deleted.",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { type: "object", required: ["decision"], properties: { decision: { type: "string", enum: ["SELECT", "REJECT"] } } },
            },
          },
        },
        responses: { "200": item("Candidate", "Updated candidate."), ...commonErrors },
      },
    },

    "/v1/stats": {
      get: {
        tags: ["Reports"],
        summary: "Headline aggregates: positions by status, pipeline by stage, time to hire.",
        responses: { "200": { description: "Aggregates." }, ...commonErrors },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        description: "Either a user JWT from /v1/auth/login or a machine key from API_KEYS.",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" }, details: {} } },
        },
      },
      Bilingual: bilingual,
      Position: {
        type: "object",
        properties: {
          id: { type: "string" },
          title: bilingual,
          kind: { type: "string", enum: ["CEO", "DEPT_HEAD", "TEAM_LEAD", "MEMBER"] },
          status: { type: "string", enum: ["VACANT", "HIRING", "FILLED"] },
          jobDescription: { type: ["string", "null"] },
          note: { type: ["string", "null"] },
          teamId: { type: ["string", "null"] },
          departmentId: { type: ["string", "null"] },
          employee: { type: ["object", "null"] },
        },
      },
      Team: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: bilingual,
          departmentId: { type: "string" },
          lead: { $ref: "#/components/schemas/Position" },
          positions: { type: "array", items: { $ref: "#/components/schemas/Position" } },
        },
      },
      Department: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: bilingual,
          color: { type: "string" },
          head: { $ref: "#/components/schemas/Position" },
          teams: { type: "array", items: { $ref: "#/components/schemas/Team" } },
        },
      },
      Employee: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: bilingual,
          email: { type: "string" },
          phone: { type: ["string", "null"] },
          personnelNo: { type: ["string", "null"] },
          status: { type: "string", enum: ["ACTIVE", "OFFBOARDING", "SETTLED"] },
          startDate: { type: ["string", "null"], format: "date-time" },
          position: { type: ["object", "null"] },
          department: { type: ["object", "null"] },
        },
      },
      Candidate: {
        type: "object",
        properties: {
          id: { type: "string" },
          requestId: { type: "string" },
          name: bilingual,
          email: { type: "string" },
          source: { type: "string" },
          ai: {
            type: "object",
            properties: {
              score: { type: "integer" },
              match: { type: "integer" },
              summary: bilingual,
              strengths: { type: "array", items: { type: "string" } },
              risks: { type: "array", items: { type: "string" } },
            },
          },
          skills: { type: "array", items: { type: "string" } },
          status: { type: "string", enum: ["NEW", "RANKED", "SELECTED", "REJECTED", "IN_INTERVIEW", "FINAL", "HIRED"] },
          hidden: { type: "boolean" },
        },
      },
      Interview: {
        type: "object",
        properties: {
          id: { type: "string" },
          candidateId: { type: "string" },
          stage: { type: "string" },
          type: { type: "string", enum: ["PHONE", "ONLINE", "IN_PERSON"] },
          interviewer: { type: "string" },
          date: { type: "string", format: "date-time" },
          startTime: { type: "string" },
          status: { type: "string", enum: ["SCHEDULED", "COMPLETED", "CANCELLED"] },
          result: { type: ["string", "null"], enum: ["PASS", "FAIL", null] },
          score: { type: ["integer", "null"] },
        },
      },
      HiringRequest: {
        type: "object",
        properties: {
          id: { type: "string" },
          code: { type: "string", examples: ["HR-024"] },
          position: bilingual,
          department: bilingual,
          reason: { type: "string", enum: ["NEW_POSITION", "REPLACEMENT"] },
          priority: { type: "string", enum: ["HIGH", "MEDIUM", "LOW"] },
          stage: { type: "integer", minimum: 1, maximum: 5 },
          status: { type: "string" },
          requestDate: { type: "string", format: "date-time" },
        },
      },
      HiringRequestDetail: {
        allOf: [
          { $ref: "#/components/schemas/HiringRequest" },
          {
            type: "object",
            properties: {
              approvals: { type: "array", items: { type: "object" } },
              jobDescription: { type: ["object", "null"] },
              candidates: { type: "array", items: { $ref: "#/components/schemas/Candidate" } },
              interviews: { type: "array", items: { $ref: "#/components/schemas/Interview" } },
              offer: { type: ["object", "null"] },
            },
          },
        ],
      },
    },
  },
} as const;
