// The moving parts come from a file of their own. If one is not there four seconds after its place has come into sight, its place says so: page.css has the words, and the Tab key passes over what cannot be pressed.
const seen = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    seen.unobserve(target);
    setTimeout(() => target.setAttribute("data-late", ""), 4000);
  }
});
for (const part of document.querySelectorAll(".arena, .pair, .trial")) seen.observe(part);
