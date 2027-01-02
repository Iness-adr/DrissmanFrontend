// Droits du faux backend (développement et tests seulement). Deux contrôles, dans cet ordre :
//  1. le rôle : les acteurs autorisés viennent du contrat (`x-actors`), jamais d'une liste recopiée ici → 403 ;
//  2. le périmètre (RM-001) : ses dossiers, ses séances, son site ou son organisation → 404, sans dire que la donnée existe.
import { readFileSync } from "node:fs";
import { parse } from "yaml";

const contract = parse(readFileSync(new URL("../docs/api/drissman-openapi.maquette.yaml", import.meta.url), "utf8"), { maxAliasCount: -1 });
const ROUTES = Object.entries(contract.paths)
  .flatMap(([path, item]) =>
    Object.entries(item)
      .filter(([, operation]) => operation?.operationId)
      .map(([method, operation]) => ({ method: method.toUpperCase(), pattern: new RegExp(`^${path.replace(/\{[^}]+\}/g, "[^/]+")}$`), parameters: path.split("{").length, id: operation.operationId, actors: operation["x-actors"] }))
  )
  // Un chemin fixe passe avant un chemin à paramètre.
  .sort((a, b) => a.parameters - b.parameters);

const OWN_APPLICATION = ["getOrganization", "uploadOrganizationDocument", "listOrganizationDocuments"];

/** Ce à quoi se rattache la donnée visée ; `null` si elle n'existe pas, `{}` si la route ne vise aucune donnée. */
function resourceOf(world, path) {
  const [root, id] = path.replace(/^\/api\/v1\//, "").split("/");
  const enrollments = [...world.enrollments.values()];
  const ofEnrollment = item => item && { siteIds: [item.siteId], studentId: item.student.id, instructorIds: world.lessons.filter(lesson => lesson.enrollmentId === item.id).map(lesson => lesson.instructor.id), viaLessons: true };
  const ofLesson = item => item && { siteIds: [item.siteId], studentId: item.student.id, instructorIds: [item.instructor.id] };
  const ofSite = item => item && { siteIds: [item.siteId] };
  if (!id) return {};
  switch (root) {
    case "sites": return world.sites.some(site => site.id === id) ? { siteIds: [id] } : null;
    case "organizations": {
      const organization = world.organizations.find(item => item.id === id);
      return organization ? { organizationId: id, ownerId: organization.owner } : null;
    }
    case "enrollments": return ofEnrollment(world.enrollments.get(id));
    case "enrollment-documents": return ofEnrollment(enrollments.find(item => item.documents.some(document => document.id === id)));
    case "payments": return ofEnrollment(enrollments.find(item => item.payments.some(entry => entry.payment.id === id)));
    case "lessons": return ofLesson(world.lessons.find(item => item.id === id));
    case "absence-reports": return ofLesson(world.lessons.find(item => item.id === world.absences.get(id)?.lessonId));
    case "offers": return ofSite(world.offers.find(item => item.id === id));
    case "vehicles": return ofSite(world.vehicles.find(item => item.id === id));
    case "assignments": return ofSite(world.assignments.find(item => item.id === id));
    case "instructors": return { siteIds: world.assignments.filter(item => item.user.id === id && !item.revokedAt).map(item => item.siteId), instructorIds: [id] };
    case "instructor-absences": {
      const item = world.unavailabilities.get(id);
      return item?.instructor ? { siteIds: item.siteIds, instructorIds: [item.resourceId] } : null;
    }
    case "unavailabilities": return world.unavailabilities.get(id) ?? null;
    default: return {};
  }
}

/** `null` si l'appel est permis, sinon le statut à renvoyer. */
export function refusal({ world, persona, assignments }, method, path) {
  const route = ROUTES.find(item => item.method === method && item.pattern.test(path));
  if (!route) return 404;
  if (route.actors.includes("TOUT_UTILISATEUR_CONNECTE")) return null;
  const me = persona.user.id;
  const resource = resourceOf(world, path);
  // Le contrat réserve les pièces d'une demande au super-gérant, rôle que le demandeur n'obtient qu'après
  // l'approbation : il garde donc l'accès à sa propre demande, et à rien d'autre.
  if (resource?.ownerId === me && OWN_APPLICATION.includes(route.id)) return null;
  const grants = assignments.filter(item => route.actors.includes(item.role));
  if (grants.length === 0) return 403;
  if (!resource) return 404;
  if (Object.keys(resource).length === 0) return null;
  const { siteIds = [], organizationId, studentId, instructorIds = [], viaLessons = false } = resource;
  const organizations = [organizationId, ...siteIds.map(id => world.sites.find(site => site.id === id)?.organizationId)];
  const covered = grant => {
    switch (grant.role) {
      case "SUPER_ADMIN": return true;
      case "SUPER_GERANT": return organizations.includes(grant.organizationId);
      case "ELEVE": return studentId === me;
      // Un dossier s'ouvre au moniteur par ses séances seulement : sans séance, aucun moniteur ne le lit (décision 4).
      case "MONITEUR": return instructorIds.includes(me) || (!viaLessons && instructorIds.length === 0 && siteIds.includes(grant.siteId));
      default: return siteIds.includes(grant.siteId);
    }
  };
  return grants.some(covered) ? null : 404;
}
