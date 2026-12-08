// Template links are never prompted for or transplanted between courses.
// "modules" resolves to the current course's Modules page; every other destination is left as a "#"
// placeholder for the author to link with Canvas's own link tool after inserting.
export function prepareTemplate(html, context, doc) {
  const container = doc.createElement('div');
  container.innerHTML = html;
  for (const link of container.querySelectorAll('a[data-lxd-destination]')) {
    const destination = link.dataset.lxdDestination;
    const href = destination === 'modules' && context?.courseId && context?.origin
      ? `${context.origin}/courses/${context.courseId}/modules`
      : '#';
    link.setAttribute('href', href);
    link.removeAttribute('data-lxd-destination');
    for (const attr of Array.from(link.attributes)) if (attr.name.startsWith('data-api-') || attr.name === 'data-course-type' || attr.name === 'data-published') link.removeAttribute(attr.name);
  }
  return container.innerHTML;
}
