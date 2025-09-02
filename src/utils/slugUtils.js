/**
 * Utility functions for creating and parsing URL slugs from names
 */

/**
 * Convert a name to a URL-friendly slug
 * @param {string} name - The name to convert
 * @returns {string} - URL-friendly slug
 */
export const createSlug = (name) => {
  if (!name) return '';
  
  return name
    .toLowerCase()
    .trim()
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ç]/g, 'c')
    .replace(/[ñ]/g, 'n')
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .replace(/^-|-$/g, ''); // Remove leading/trailing hyphens
};

/**
 * Create a URL with name slug but store ID in state for API calls
 * @param {string} name - Professional name
 * @param {number} id - Professional ID
 * @returns {object} - Object with slug and id
 */
export const createProfileUrl = (name, id) => {
  const slug = createSlug(name);
  return {
    url: `/recherche/profil/${slug}`,
    id: id
  };
};
