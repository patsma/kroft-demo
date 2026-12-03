/** The lead form is part of the demo: it validates, then says plainly that nothing was sent. */
export function initForm(form) {
  const note = form.querySelector(".note");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    note.textContent = "Demo form. Nothing was sent.";
    note.classList.add("is-sent");
  });
}
