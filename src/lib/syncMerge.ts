/**
 * Mezcla de datos entre dispositivos (sin dependencias, para poder probarla).
 *
 * merge3(base, local, remote): "base" es lo último que este dispositivo vio
 * sincronizado; "local" lo que tiene ahora (con sus cambios pendientes) y
 * "remote" lo que hay en la nube. Se aplican los cambios locales sobre lo
 * remoto, así dos personas pueden escribir a la vez sin pisarse:
 * - objetos: clave por clave;
 * - listas: elemento por elemento, según su identidad (id, usuario, etc.);
 * - valores sueltos: gana el cambio local si lo hubo; si no, lo remoto.
 */

type Json = unknown

const isObject = (value: Json): value is Record<string, Json> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value)

const same = (a: Json, b: Json) => JSON.stringify(a) === JSON.stringify(b)

/** Identidad de un elemento de lista: id, token, usuario… o su contenido. */
export function itemIdentity(item: Json): string {
  if (isObject(item)) {
    for (const field of ["id", "token", "nexarUser", "email", "key"]) {
      const value = item[field]
      if (typeof value === "string" && value) {
        return `${field}:${field === "email" ? value.trim().toLowerCase() : value}`
      }
    }
    // Asistencias: una marca por actividad, día y persona.
    if (
      typeof item.activityId === "string" &&
      typeof item.date === "string" &&
      typeof item.personKey === "string"
    ) {
      return `asistencia:${item.activityId}|${item.date}|${item.personKey}`
    }
  }
  return `json:${JSON.stringify(item)}`
}

function mergeArrays(base: Json[], local: Json[], remote: Json[]): Json[] {
  const baseMap = new Map(base.map((item) => [itemIdentity(item), item]))
  const localMap = new Map(local.map((item) => [itemIdentity(item), item]))
  const result = new Map(remote.map((item) => [itemIdentity(item), item]))
  // Lo que este dispositivo borró.
  for (const id of baseMap.keys()) {
    if (!localMap.has(id)) result.delete(id)
  }
  // Lo que este dispositivo agregó o cambió.
  for (const [id, item] of localMap) {
    const before = baseMap.get(id)
    if (before === undefined) {
      if (!result.has(id)) result.set(id, item)
      else result.set(id, merge3(undefined, item, result.get(id)))
    } else if (!same(before, item)) {
      result.set(id, result.has(id) ? merge3(before, item, result.get(id)) : item)
    }
  }
  return [...result.values()]
}

function mergeObjects(
  base: Record<string, Json>,
  local: Record<string, Json>,
  remote: Record<string, Json>,
): Record<string, Json> {
  const result: Record<string, Json> = { ...remote }
  const keys = new Set([...Object.keys(base), ...Object.keys(local)])
  for (const key of keys) {
    const inBase = key in base
    const inLocal = key in local
    if (inBase && !inLocal) {
      delete result[key]
    } else if (inLocal && (!inBase || !same(base[key], local[key]))) {
      result[key] = key in remote ? merge3(base[key], local[key], remote[key]) : local[key]
    }
  }
  return result
}

export function merge3(base: Json, local: Json, remote: Json): Json {
  if (remote === undefined) return local
  if (local === undefined) return remote
  if (Array.isArray(local) && Array.isArray(remote)) {
    return mergeArrays(Array.isArray(base) ? base : [], local, remote)
  }
  if (isObject(local) && isObject(remote)) {
    return mergeObjects(isObject(base) ? base : {}, local, remote)
  }
  if (base !== undefined && same(base, local)) return remote
  return local
}
