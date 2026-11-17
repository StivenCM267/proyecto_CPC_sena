export const homeFor = (user) =>
  user?.role === "admin" || user?.role === "empleado"
    ? "/admin"
    : user?.role === "estudiante"
      ? "/mi-viaje"
      : "/mi-cuenta";
export function destinationFor(user, next) {
  if (!next || !/^\/(?!\/)/.test(next) || next.includes("\\"))
    return homeFor(user);
  const path = next
    .split(/[?#]/)[0]
    .replace(/\.html$/, "")
    .replace(/\/$/, "");
  if (["/login", "/admin", "/mi-cuenta", "/mi-viaje"].includes(path))
    return homeFor(user);
  return next;
}
