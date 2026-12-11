let data = null;
//--------------sidebar open -------------------

const sidebar = document.querySelector("#sidebar");
const backdrop = document.querySelector("#backdrop");
const menuBtn = document.querySelector("#menu-btn");

function setMenu(open) {
  sidebar.classList.toggle("sidebar--open", open);
  backdrop.hidden = !open;
  menuBtn.setAttribute("aria-expanded", open);
}

menuBtn.addEventListener("click", () => {
  setMenu(!sidebar.classList.contains("sidebar--open"));
});

backdrop.addEventListener("click", () => setMenu(false));

document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") setMenu(false);
});
 
//--------------Load Data -------------------

async function loadData() {
  const response = await fetch("./data.json");
  if(!response.ok) {
    throw new Error(`Could not load data: (status: ${response.status})`);
  }
  return await response.json();
}

//--------------Show Data -------------------

function showProfile(profile) {
  document.querySelector("#prof-name").textContent = profile.name;
  document.querySelector("#prof-role").textContent = profile.role;
  document.querySelector("#prof-email").textContent = profile.email;
  document.querySelector("#prof-start").textContent = profile.start;

  document.querySelector("#side-name").textContent = profile.name;
  document.querySelector("#side-role").textContent = profile.role;
}

function showAssignments(assignments) {
	const list = document.querySelector("#asg-list");
	const template = document.querySelector("#asg-template");
	list.textContent = "";

	assignments.forEach((asg) => {
		const row = template.content.cloneNode(true);

		row.querySelector("[data-col='title']").textContent = asg.title;
		row.querySelector("[data-col='due']").textContent = asg.due;

		const badge = row.querySelector(".badge");
		badge.textContent = asg.status.replace("-", " ");
		badge.classList.add("badge--" + asg.status);

		row.querySelector(".progress__fill").style.width = asg.progress + "%";
		row.querySelector(".progress").setAttribute("aria-valuenow", asg.progress);
		row.querySelector(".asg-more").dataset.id = asg.id;

		list.append(row);
	});
}

function showProgress(assignments) {
  const totalProgress = assignments.length;
  const inProgress = assignments.filter((asg) => asg.status === "in-progress").length;
  const doneProgress = assignments.filter((asg) => asg.status === "done").length;

  const overallProgress = totalProgress === 0 ? 0 : Math.round(assignments.reduce((sum, asg) => sum + asg.progress, 0) / totalProgress);

  document.querySelector("#prog-total").textContent = totalProgress;
  document.querySelector("#prog-doing").textContent = inProgress;
  document.querySelector("#prog-done").textContent = doneProgress;
  document.querySelector("#prog-percent").textContent = `${overallProgress}%`;
  document.querySelector("#prog-fill").style.width = `${overallProgress}%`;
  document.querySelector("#prog-bar").setAttribute("aria-valuenow", `${overallProgress}`);
  document.querySelector("#prog-pending").textContent = assignments.filter((asg) => asg.status === "pending").length;
}

function showNotifications(notifications) {
  const list = document.querySelector("#note-list");
  list.textContent = "";

  notifications.forEach((note) => {
    const item = document.createElement("li");
    item.textContent = note.message;
    list.append(item);
  });
}

function showApplicationStatus(application) {
  document.querySelector("#stat-position").textContent = application.position;
  document.querySelector("#stat-stage").textContent = application.stage;
  document.querySelector("#stat-updated").textContent = application.updated;
}

// ---------- Theme Toggle and storage ----------

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector("#theme-btn").setAttribute("aria-pressed", theme === "dark");
}

function loadTheme() {
  const saved = localStorage.getItem("theme");
  applyTheme(saved === "dark" ? "dark" : "light");
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  applyTheme(next);
  localStorage.setItem("theme", next);
  showToast(`Switched to ${next} theme`);

}
// ---------- filters ----------

let filters = {search: "", status: "all"};

function updateUrl() {
  const params = new URLSearchParams();
  if(filters.status !== "all") {
    params.set("status", filters.status);
  }
  if(filters.search !== "") {
    params.set("search", filters.search);
  }

  const query = params.toString();
  history.replaceState(null, "", query ? "?" + query : window.location.pathname);
}

function saveFilters() {
  localStorage.setItem("filters", JSON.stringify(filters));
  updateUrl();
}

function loadFilters() {
  const validStatus = ["all", "pending", "in-progress", "done"];

  try {
    const saved = JSON.parse(localStorage.getItem("filters"));
    if(saved && typeof saved.search === "string" && validStatus.includes(saved.status)) {
      filters = saved;
    }
  } catch (error) {
    console.error(error);
  }

  const params = new URLSearchParams(window.location.search);
  const urlStatus = params.get("status");
  const urlSearch = params.get("search");
  if(validStatus.includes(urlStatus)) {
    filters.status = urlStatus;
  }
  if(urlSearch !== null) {
    filters.search = urlSearch;
  }
  document.querySelector("#asg-search").value = filters.search;
	document.querySelector("#asg-filter").value = filters.status;
}

function applyFilters() {
  const text = filters.search.trim().toLowerCase();
  const result = data.assignments.filter((asg) => {
    const matchStatus = filters.status === "all" || asg.status === filters.status;
    const matchText = asg.title.toLowerCase().includes(text);

    return matchStatus && matchText;
  });
  showAssignments(result);
  document.querySelector("#asg-empty").hidden = result.length > 0;
};

document.querySelector("#asg-filter").addEventListener("change", (event) => {
  filters.status = event.target.value;
  saveFilters();
  applyFilters();
});

let searchTimer;
document.querySelector("#asg-search").addEventListener("input", (event) => {
  clearTimeout(searchTimer);

  searchTimer = setTimeout(() => {
    filters.search = event.target.value;
    saveFilters();
    applyFilters();
  }, 300);
});

// ---------- Session ----------

function showSession() {
  let start = sessionStorage.getItem("sessionStart");
  if(!start) {
    start = new Date().toLocaleTimeString();
    sessionStorage.setItem("sessionStart", start);
  }
  document.querySelector("#prof-session").textContent = start;
}

// ---------- Modal ----------

const modal = document.querySelector("#modal");

function openModal(asg) {
	document.querySelector("#modal-title").textContent = asg.title;
	document.querySelector("#modal-desc").textContent = asg.description;
	document.querySelector("#modal-status").textContent = asg.status.replace("-", " ");
	document.querySelector("#modal-due").textContent = asg.due;
	document.querySelector("#modal-progress").textContent = asg.progress + "%";
	modal.showModal();
}

document.querySelector("#asg-list").addEventListener("click", (event) => {
	const btn = event.target.closest(".asg-more");
	if (!btn || !data) return;

	const id = Number(btn.dataset.id);
	const asg = data.assignments.find((item) => item.id === id);
	if (asg) {
		openModal(asg);
	}
});

document.querySelector("#modal-close").addEventListener("click", () => {
	modal.close();
});

modal.addEventListener("click", (event) => {
	if (event.target === modal) {
		modal.close();
	}
});

// ---------- Toasts ----------

function showToast(message) {
	const container = document.querySelector("#toasts");
	const toast = document.createElement("div");
	toast.className = "toast";
	toast.textContent = message;

	container.append(toast);

	setTimeout(() => {
		toast.remove();
	}, 3000);
}

// ---------- Scroll Spy (IntersectionObserver) ----------

function setupNavigationObserver() {
	const sections = document.querySelectorAll("main section[id]");
	const navLinks = document.querySelectorAll(".topbar__link");

	const observer = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (entry.isIntersecting) {
				const id = entry.target.id;
				navLinks.forEach((link) => {
					link.classList.toggle("topbar__link--active", link.getAttribute("href") === `#${id}`);
				});
			}
		});
	}, {
		rootMargin: "-35% 0px -55% 0px"
	});

	sections.forEach((section) => observer.observe(section));
}

// ---------- Application Form (FormData) ----------

function loadSavedApplication(defaultApp) {
	try {
		const saved = JSON.parse(localStorage.getItem("application"));
		if (saved && saved.position && saved.stage) {
			return saved;
		}
	} catch (error) {
		console.error(error);
	}
	return defaultApp;
}

document.querySelector("#app-form").addEventListener("submit", (event) => {
	event.preventDefault();

	const form = event.target;
	const saveBtn = form.querySelector("button[type='submit']");
	const formData = new FormData(form);

	saveBtn.disabled = true;
	saveBtn.classList.add("btn--loading");
	saveBtn.textContent = "Saving...";
	form.setAttribute("aria-busy", "true");

	setTimeout(() => {
		const updatedApp = {
			name: formData.get("name").trim(),
			email: formData.get("email").trim(),
			position: formData.get("position").trim(),
			stage: formData.get("stage"),
			note: formData.get("note").trim(),
			updated: new Date().toISOString().split("T")[0]
		};

		showApplicationStatus(updatedApp);
		localStorage.setItem("application", JSON.stringify(updatedApp));
		showToast("Application status updated");
		form.reset();

		saveBtn.disabled = false;
		saveBtn.classList.remove("btn--loading");
		saveBtn.textContent = "Save";
		form.removeAttribute("aria-busy");
	}, 800);
});

// ---------- Error Handling ----------

function showError(message) {
	const errorBox = document.querySelector("#error-msg");
	if (errorBox) {
		errorBox.textContent = message;
		errorBox.hidden = false;
	}
}

// ---------- Start ----------

async function init() {
  try {
    data = await loadData();
    if (!data || !data.profile || !Array.isArray(data.assignments) || !Array.isArray(data.notifications) || !data.application) {
			throw new Error("Dashboard data is incomplete or invalid.");
		}
    showProfile(data.profile);
    loadFilters();
    applyFilters();
    showProgress(data.assignments);
    showApplicationStatus(loadSavedApplication(data.application));
    showNotifications(data.notifications);
  } catch (error) {
    console.error(error);
    showError("Unable to load dashboard data. Please refresh or try again later.");
  }
}
loadTheme();
init();
showSession();
setupNavigationObserver();

document.querySelector("#theme-btn").addEventListener("click", toggleTheme);