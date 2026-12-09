// crypto.randomUUID solo existe en HTTPS; esto funciona también al probar en la red local.
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
