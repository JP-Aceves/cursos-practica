document.querySelector("#b").addEventListener("click", () => {
  document.title = "cambiado por addEventListener";
});
document.querySelector("#a").click();
console.log("tras a:", document.title);
document.querySelector("#b").click();
console.log("tras b:", document.title);
