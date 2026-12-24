/**
 * Moves to a page of this app with a full page load. Use it when the user
 * changes, on login and logout. A normal navigation would keep pages in memory
 * that belong to the previous user.
 */
export function loadPage(path: string) {
  window.location.assign(path);
}
