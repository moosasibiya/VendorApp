// Single source of truth for legal identity values used by /privacy and
// /terms. Never hardcode a registered company name in copy — read it from
// here, so there is exactly one place to fill in once incorporation and
// legal review are complete. See docs/VENDR_PRODUCT_SPEC.md's "Unresolved
// decisions" for why this is still empty.

export function getLegalEntityName(): string | null {
  const value = process.env.NEXT_PUBLIC_LEGAL_ENTITY_NAME?.trim();
  return value ? value : null;
}

export function getPrivacyEmail(): string {
  return process.env.NEXT_PUBLIC_PRIVACY_EMAIL?.trim() || "privacy@vendr.studio";
}

export function getLegalEmail(): string {
  return process.env.NEXT_PUBLIC_LEGAL_EMAIL?.trim() || "legal@vendr.studio";
}

// Shared entity-identity sentence used by both /privacy and /terms — kept in
// one place so the two pages can never describe Vendr's operating entity
// differently from each other.
export function getEntityLine(): string {
  const entityName = getLegalEntityName();
  return entityName
    ? `Vendr is operated by ${entityName}, a South African private company.`
    : "Vendr will be operated by a South African private company; our registered company details will be published here once incorporation is complete.";
}
