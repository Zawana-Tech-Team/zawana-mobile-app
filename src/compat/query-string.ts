import queryString from 'query-string';

/** Preserve Expo Router 57's namespace API while using the patched query parser. */
export const { parse, stringify, parseUrl, stringifyUrl, extract, pick, exclude } = queryString;
export default queryString;
