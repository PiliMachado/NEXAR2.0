// Comentarios de mediadores, por id de actividad. Solo se muestran en la
// ficha de la actividad a la que pertenecen; si no hay, la sección no aparece.

export type Testimonial = { quote: string; author: string }

export const activityTestimonials: Record<string, Testimonial> = {
  // Taichi y meditación (primera ficha documentada).
  "detail-taichi": {
    quote: "Mi mamá va hace tres meses y le encantó, el grupo es muy cálido",
    author: "Mariana, mediadora",
  },
}
