class Course {
  constructor(data = {}) {
    this.id = data.id ?? "N/A";
    this.title = data.title ?? "Untitled";
    this.department = data.department ?? "Unknown";
    this.level = Number.isFinite(data.level) ? data.level : "N/A";
    this.credits = Number.isFinite(data.credits) ? data.credits : "N/A";
    this.instructor = data.instructor ?? "TBA";
    this.description = data.description ?? "No description provided.";
    this.semester = data.semester ?? "Unknown";
  }

  matchesFilters(filters) {
    const deptOk = filters.department === "All" || this.department === filters.department;
    const levelOk = filters.level === "All" || String(this.level) === filters.level;
    const creditsOk = filters.credits === "All" || String(this.credits) === filters.credits;
    const instrOk = filters.instructor === "All" || this.instructor === filters.instructor;
    return deptOk && levelOk && creditsOk && instrOk;
  }

  toDetailsHTML() {
    return `
      <h3>${this.id}</h3>
      <p><strong>Title:</strong> ${this.title}</p>
      <p><strong>Department:</strong> ${this.department}</p>
      <p><strong>Level:</strong> ${this.level}</p>
      <p><strong>Credits:</strong> ${this.credits}</p>
      <p><strong>Instructor:</strong> ${this.instructor}</p>
      <p><strong>Semester:</strong> ${this.semester}</p>
      <p>${this.description}</p>
    `;
  }
}

// DOM refs
const fileInput = document.getElementById("fileInput");
const errorEl = document.getElementById("error");

const departmentSelect = document.getElementById("departmentSelect");
const levelSelect = document.getElementById("levelSelect");
const creditsSelect = document.getElementById("creditsSelect");
const instructorSelect = document.getElementById("instructorSelect");
const sortSelect = document.getElementById("sortSelect");

const courseListEl = document.getElementById("courseList");
const courseDetailsEl = document.getElementById("courseDetails");

// state
let courses = [];
let filteredCourses = [];
let activeCourseId = null;

const getFilters = () => ({
  department: departmentSelect.value,
  level: levelSelect.value,
  credits: creditsSelect.value,
  instructor: instructorSelect.value
});

// Semester normalization
const semesterOrder = {
  Winter: 1,
  Spring: 2,
  Summer: 3,
  Fall: 4
};

function semesterKey(semesterStr) {
  if (typeof semesterStr !== "string") return Number.POSITIVE_INFINITY;
  const match = semesterStr.trim().match(/^(Winter|Spring|Summer|Fall)\s+(\d{4})$/i);
  if (!match) return Number.POSITIVE_INFINITY;

  const season = match[1][0].toUpperCase() + match[1].slice(1).toLowerCase();
  const year = parseInt(match[2], 10);
  const seasonVal = semesterOrder[season] ?? 9;

  return year * 10 + seasonVal;
}

// Sort function
function applySort(list) {
  const sortVal = sortSelect.value;
  const sorted = [...list];

  sorted.sort((a, b) => {
    switch (sortVal) {
      case "id-asc":
        return a.id.localeCompare(b.id);
      case "id-desc":
        return b.id.localeCompare(a.id);
      case "title-asc":
        return a.title.localeCompare(b.title);
      case "title-desc":
        return b.title.localeCompare(a.title);
      case "semester-asc":
        return semesterKey(a.semester) - semesterKey(b.semester);
      case "semester-desc":
        return semesterKey(b.semester) - semesterKey(a.semester);
      default:
        return 0;
    }
  });

  return sorted;
}

// Rendering
function renderCourseList(list) {
  courseListEl.innerHTML = "";

  if (list.length === 0) {
    courseListEl.classList.add("empty");
    courseListEl.textContent = "No courses match your filters.";
    courseDetailsEl.innerHTML = "Click a course to see details.";
    return;
  }

  courseListEl.classList.remove("empty");

  list.forEach(course => {
    const item = document.createElement("div");
    item.className = "course-item";
    item.dataset.id = course.id;
    item.textContent = course.id;

    if (course.id === activeCourseId) {
      item.classList.add("active");
    }

    item.addEventListener("click", () => {
      activeCourseId = course.id;
      courseDetailsEl.innerHTML = course.toDetailsHTML();
      renderCourseList(filteredCourses); // re-highlight active
    });

    courseListEl.appendChild(item);
  });
}

function populateDropdown(selectEl, values) {
  selectEl.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "All";
  allOpt.textContent = "All";
  selectEl.appendChild(allOpt);

  values.forEach(v => {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    selectEl.appendChild(opt);
  });
}

function buildFilterOptions() {
  const departments = [...new Set(courses.map(c => c.department))].sort();
  const levels = [...new Set(courses.map(c => String(c.level)))].sort((a, b) => Number(a) - Number(b));
  const credits = [...new Set(courses.map(c => String(c.credits)))].sort((a, b) => Number(a) - Number(b));
  const instructors = [...new Set(courses.map(c => c.instructor ?? "TBA"))].sort();

  populateDropdown(departmentSelect, departments);
  populateDropdown(levelSelect, levels);
  populateDropdown(creditsSelect, credits);
  populateDropdown(instructorSelect, instructors);
}

function applyFiltersAndSort() {
  const filters = getFilters();

  // REQUIRED: use filter()
  filteredCourses = courses.filter(c => c.matchesFilters(filters));

  filteredCourses = applySort(filteredCourses);

  // keep active in view (or reset if filtered out)
  if (!filteredCourses.some(c => c.id === activeCourseId)) {
    activeCourseId = null;
    courseDetailsEl.innerHTML = "Click a course to see details.";
  }

  renderCourseList(filteredCourses);
}

// Error helper
function showError(msg) {
  errorEl.textContent = msg;
  errorEl.classList.remove("hidden");
}

function clearError() {
  errorEl.textContent = "";
  errorEl.classList.add("hidden");
}

// File loading
fileInput.addEventListener("change", (e) => {
  clearError();

  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const raw = JSON.parse(reader.result);

      if (!Array.isArray(raw)) {
        throw new Error("JSON must be an array of course objects.");
      }

      courses = raw.map(obj => new Course(obj));
      activeCourseId = null;

      buildFilterOptions();
      applyFiltersAndSort();
    } catch (err) {
      courses = [];
      filteredCourses = [];
      activeCourseId = null;

      courseListEl.classList.add("empty");
      courseListEl.textContent = "Load a JSON file to see courses.";
      courseDetailsEl.textContent = "Click a course to see details.";

      showError("Invalid JSON file format.");
      console.error(err);
    }
  };

  reader.onerror = () => {
    showError("Could not read file.");
  };

  reader.readAsText(file);
});

// Filter listeners
[departmentSelect, levelSelect, creditsSelect, instructorSelect, sortSelect]
  .forEach(sel => sel.addEventListener("change", applyFiltersAndSort));
