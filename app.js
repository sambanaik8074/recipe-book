// app.js
// Simple offline Recipe Book using localStorage

const sampleRecipes = [
  {
    id: cryptoRandomId(),
    title: "Classic Pancakes",
    ingredients: ["flour","milk","eggs","baking powder","salt","sugar"],
    instructions: "Mix dry ingredients. Whisk in milk and eggs until smooth. Cook on a greased skillet until golden.",
    time: 20,
    createdAt: Date.now()
  },
  {
    id: cryptoRandomId(),
    title: "Tomato Basil Pasta",
    ingredients: ["pasta","tomato","garlic","basil","olive oil","salt"],
    instructions: "Cook pasta. Sauté garlic and tomatoes, toss with pasta and basil, drizzle olive oil.",
    time: 25,
    createdAt: Date.now() - 1000 * 60 * 60
  },
  {
    id: cryptoRandomId(),
    title: "Avocado Toast",
    ingredients: ["bread","avocado","salt","pepper","lemon"],
    instructions: "Toast bread. Smash avocado with lemon, salt & pepper. Spread on toast.",
    time: 10,
    createdAt: Date.now() - 1000 * 60 * 60 * 5
  }
];

const LS_KEY = "recipebook.recipes";
const FAV_KEY = "recipebook.favorites";

const recipesGrid = document.getElementById("recipesGrid");
const searchInput = document.getElementById("searchInput");
const showAddBtn = document.getElementById("showAddBtn");
const addPanel = document.getElementById("addPanel");
const addForm = document.getElementById("addForm");
const closeAdd = document.getElementById("closeAdd");
const showFavBtn = document.getElementById("showFavBtn");
const favPanel = document.getElementById("favPanel");
const favList = document.getElementById("favList");
const exportFav = document.getElementById("exportFav");
const importFav = document.getElementById("importFav");
const importFile = document.getElementById("importFile");
const clearFavs = document.getElementById("clearFavs");
const sortSelect = document.getElementById("sortSelect");

const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

let recipes = loadRecipes();
let favorites = loadFavorites();
render();

// ========== helpers ==========
function cryptoRandomId(){ return 'r_' + Math.random().toString(36).slice(2,10) }
function saveRecipes(){ localStorage.setItem(LS_KEY, JSON.stringify(recipes)) }
function saveFavorites(){ localStorage.setItem(FAV_KEY, JSON.stringify(favorites)) }

function loadRecipes(){
  const raw = localStorage.getItem(LS_KEY);
  if(raw) {
    try{ return JSON.parse(raw) } catch(e){ console.error(e) }
  }
  // first-time populate
  localStorage.setItem(LS_KEY, JSON.stringify(sampleRecipes));
  return sampleRecipes.slice();
}
function loadFavorites(){
  const raw = localStorage.getItem(FAV_KEY);
  return raw ? JSON.parse(raw) : [];
}

function render(){
  const q = searchInput.value.trim().toLowerCase();
  let list = recipes.filter(r => {
    if(!q) return true;
    const text = (r.title + " " + (r.ingredients||[]).join(" ")).toLowerCase();
    return text.includes(q);
  });

  // sorting
  const sort = sortSelect.value;
  if(sort === "alpha") list.sort((a,b)=> a.title.localeCompare(b.title));
  else if(sort === "alpha-rev") list.sort((a,b)=> b.title.localeCompare(a.title));
  else list.sort((a,b)=> b.createdAt - a.createdAt);

  recipesGrid.innerHTML = "";
  if(list.length === 0){
    recipesGrid.innerHTML = `<p style="color:var(--muted);padding:1rem">No recipes found.</p>`;
    return;
  }

  list.forEach(r => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <h3>${escapeHtml(r.title)}</h3>
      <div class="meta"><span class="badge">${r.time} min</span><span style="margin-left:auto;color:var(--muted)">Ingredients: ${r.ingredients.length}</span></div>
      <p style="color:var(--muted);margin-top:.5rem">${escapeHtml((r.instructions||"").slice(0,120))}${(r.instructions && r.instructions.length>120)?"…":""}</p>
      <div class="actions">
        <button class="btn view">View</button>
        <button class="btn outline fav">${favorites.includes(r.id) ? "Unfavorite" : "Favorite"}</button>
        <button class="btn outline" data-id="${r.id}" aria-label="Remove">Delete</button>
      </div>
    `;
    // view
    card.querySelector(".view").addEventListener("click",()=> openModal(recipeDetailHtml(r)));
    // fav toggle
    card.querySelector(".fav").addEventListener("click", e=>{
      toggleFavorite(r.id);
      render(); // re-render to update button
    });
    // delete
    card.querySelector('[data-id]').addEventListener("click", ()=>{
      if(confirm(`Delete "${r.title}"? This cannot be undone.`)){
        recipes = recipes.filter(x => x.id !== r.id);
        saveRecipes();
        favorites = favorites.filter(f => f !== r.id);
        saveFavorites();
        render();
      }
    });

    recipesGrid.appendChild(card);
  });
}

function escapeHtml(text){ return String(text||"").replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[s])) }

// ========== UI actions ==========
searchInput.addEventListener("input", debounce(()=> render(), 200));
sortSelect.addEventListener("change", render);

showAddBtn.addEventListener("click", ()=> {
  addPanel.classList.remove("hidden");
  addPanel.setAttribute("aria-hidden","false");
});
closeAdd.addEventListener("click", hideAdd);
document.getElementById("cancelAdd").addEventListener("click", hideAdd);

function hideAdd(){
  addPanel.classList.add("hidden");
  addPanel.setAttribute("aria-hidden","true");
  addForm.reset();
}

addForm.addEventListener("submit", e=>{
  e.preventDefault();
  const form = new FormData(addForm);
  const newR = {
    id: cryptoRandomId(),
    title: form.get("title").trim(),
    ingredients: form.get("ingredients").split(",").map(s=>s.trim()).filter(Boolean),
    instructions: form.get("instructions").trim(),
    time: Number(form.get("time")) || 0,
    createdAt: Date.now()
  };
  recipes.unshift(newR);
  saveRecipes();
  hideAdd();
  render();
});

// Modal
function openModal(html){
  modalBody.innerHTML = html;
  modal.classList.remove("hidden");
  modal.setAttribute("aria-hidden","false");
}
closeModal.addEventListener("click", closeModalFn);
modal.addEventListener("click", (e)=> { if(e.target === modal) closeModalFn(); });
function closeModalFn(){
  modal.classList.add("hidden");
  modal.setAttribute("aria-hidden","true");
  modalBody.innerHTML = "";
}

// favorites panel
showFavBtn.addEventListener("click", ()=> {
  favPanel.classList.remove("hidden");
  favPanel.setAttribute("aria-hidden","false");
  renderFavs();
});
document.getElementById("closeFav").addEventListener("click", ()=> {
  favPanel.classList.add("hidden");
  favPanel.setAttribute("aria-hidden","true");
});

function toggleFavorite(id){
  if(favorites.includes(id)){
    favorites = favorites.filter(x=>x!==id);
  } else {
    favorites.push(id);
  }
  saveFavorites();
}

function renderFavs(){
  if(favorites.length === 0){
    favList.innerHTML = `<p style="color:var(--muted)">No favorites yet. Click "Favorite" on any recipe to save it here.</p>`;
    return;
  }
  const list = favorites.map(id => recipes.find(r => r.id === id)).filter(Boolean);
  favList.innerHTML = "";
  list.forEach(r=>{
    const el = document.createElement("div");
    el.className = "card";
    el.style.marginBottom = ".6rem";
    el.innerHTML = `<h3>${escapeHtml(r.title)}</h3>
      <div class="meta"><span class="badge">${r.time} min</span></div>
      <div style="margin-top:.5rem"><button class="btn view">View</button>
      <button class="btn outline unfav">Remove</button></div>`;
    el.querySelector(".view").addEventListener("click", ()=> openModal(recipeDetailHtml(r)));
    el.querySelector(".unfav").addEventListener("click", ()=>{
      favorites = favorites.filter(x=>x!==r.id);
      saveFavorites();
      renderFavs();
      render();
    });
    favList.appendChild(el);
  });
}

exportFav.addEventListener("click", ()=>{
  const data = JSON.stringify(favorites);
  const blob = new Blob([data], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "favorites.json"; document.body.appendChild(a); a.click();
  a.remove(); URL.revokeObjectURL(url);
});

importFav.addEventListener("click", ()=> importFile.click());
importFile.addEventListener("change", (evt)=>{
  const f = evt.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = ()=> {
    try{
      const arr = JSON.parse(reader.result);
      if(Array.isArray(arr)) {
        favorites = Array.from(new Set([...favorites, ...arr]));
        saveFavorites();
        renderFavs();
        render();
        alert("Favorites imported.");
      } else throw new Error("Not an array");
    } catch(e){
      alert("Invalid file.");
    }
  };
  reader.readAsText(f);
});

clearFavs.addEventListener("click", ()=> {
  if(confirm("Clear all favorites?")) {
    favorites = [];
    saveFavorites();
    renderFavs();
    render();
  }
});

// recipe detail markup
function recipeDetailHtml(r){
  return `
    <h2>${escapeHtml(r.title)}</h2>
    <div class="meta"><span class="badge">${r.time} min</span>
      <span style="margin-left:auto;color:var(--muted)">Ingredients: ${r.ingredients.length}</span></div>
    <h3>Ingredients</h3>
    <ul>${r.ingredients.map(i=>`<li>${escapeHtml(i)}</li>`).join("")}</ul>
    <h3>Instructions</h3>
    <p style="white-space:pre-line">${escapeHtml(r.instructions)}</p>
    <div style="margin-top:1rem;display:flex;gap:.5rem;justify-content:flex-end">
      <button class="btn favdetail">${favorites.includes(r.id) ? "Unfavorite" : "Favorite"}</button>
      <button class="btn outline" id="closeDetail">Close</button>
    </div>
  `;
}

// when modal content clicked, we need to wire favorite & close
modalBody.addEventListener("click", (e)=>{
  if(e.target.matches("#closeDetail")) closeModalFn();
  if(e.target.closest(".favdetail")){
    // find title in modal to match recipe
    const title = modalBody.querySelector("h2").textContent;
    const r = recipes.find(x=>x.title === title);
    if(r){ toggleFavorite(r.id); render(); openModal(recipeDetailHtml(r)); } // re-open detail to update label
  }
});

// tiny debounce
function debounce(fn, wait=120){
  let t;
  return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), wait) }
}
