const cancelledCheckbox = document.getElementById("cancelled-checkbox");
const filterHam = document.getElementById("filter-menu");

/**
* Location filters. Each key appears in the URL hash as "loc=<key>".
* A row is shown if it has any of the listed classes, so parent regions list all their children's classes.
* Rows in several places (e.g. "lUK lOnline") match if any one of their classes matches.
* To add a region: add an entry here, plus a sidebar button and a mobile <option> in conferences.html.
*/
const UK_CLASSES = ["lUK", "lLondon", "lNEng", "lMidlands", "lSEng", "lScotland", "lWales", "lNI"];
// USA uses the four US Census Bureau regions (state lists are in the comment above the table in conferences.html):
// lWUSA = West region, lCUSA = Midwest, lSUSA = South region, lEUSA = Northeast region
const USA_CLASSES = ["lWUSA", "lCUSA", "lSUSA", "lEUSA"];
const LOCATIONS = {
	"europe": {label: "Europe", classes: ["lWEur", "lNEur", "lEEur", ...UK_CLASSES]},
	"northern-europe": {label: "Nordics", classes: ["lNEur"]},
	"western-europe": {label: "Western Europe", classes: ["lWEur"]},
	"central-eastern-europe": {label: "Central & Eastern Europe", classes: ["lEEur"]},
	"uk": {label: "UK", classes: UK_CLASSES},
	"north-america": {label: "North America", classes: ["lNA", ...USA_CLASSES]},
	"usa": {label: "USA", classes: USA_CLASSES},
	"west-usa": {label: "USA West region", classes: ["lWUSA"]},
	"midwest-usa": {label: "USA Midwest", classes: ["lCUSA"]},
	"south-usa": {label: "USA South region", classes: ["lSUSA"]},
	"northeast-usa": {label: "USA Northeast region", classes: ["lEUSA"]},
	"south-america": {label: "South America", classes: ["lSA"]},
	"africa": {label: "Africa", classes: ["lAfrica"]},
	"asia": {label: "Asia & Middle East", classes: ["lAsia"]},
	"australasia": {label: "Australasia", classes: ["lAus"]},
	"online": {label: "Online", classes: ["lOnline"]}
};
// Old location keys, so existing links still work
const LOCATION_ALIASES = {
	"eastern-southern-europe": "central-eastern-europe",
	"western-usa": "west-usa",
	"central-usa": "midwest-usa",
	"southern-usa": "south-usa",
	"eastern-usa": "northeast-usa"
};
// Global events are shown whichever location is selected
const GLOBAL_CLASS = "lGlobal";
const ONLINE_CLASS = "lOnline";

// "Show online events" preference. Only takes effect when a place (not "All" or "Online") is selected.
let showOnline = false;

/**
* Topic synonyms: filter name in the URL -> class used on the rows
*/
const TOPIC_SYNONYMS = {
	"cagrochemistry": "cagro",
	"canalytical": "canal",
	"ceducation": "cedu",
	"cenvironment": "cenv",
	"cformulation": "cform",
	"cinorganic": "cinorg",
	"cphysical": "cphys"
};

/**
* Topic labels shown in the "Filter:" line (must match the sidebar button text)
*/
const TOPIC_LABELS = {
	"analytical": "Analytical",
	"automation": "Automation",
	"business": "Business",
	"careers": "Careers",
	"catalysis": "Catalysis",
	"chembio": "Chemical biology",
	"comp": "Computational/data",
	"diversity": "Diversity",
	"education": "Education/outreach",
	"environment": "Environment/fuels",
	"formulation": "Formulation/particle",
	"history": "History/philosophy",
	"inorganic": "Inorganic/nano",
	"mat": "Materials/polymers",
	"medchem": "Medicinal chemistry",
	"pharm": "Pharma & new mods",
	"physical": "Physical/phys org",
	"process": "Process/engineering",
	"policy": "Regulation/policy",
	"safety": "Safety",
	"synthesis": "Synthesis"
};

/**
* Updates the display of prices based on which checkboxes are checked
*/
function priceList() {
	const standard = document.getElementById("standard-price");
	const student = document.getElementById("student-price");
	const academic = document.getElementById("academic-price");
	
	const standardOutput = Array.from(document.getElementsByClassName("standard"));
	const studentOutput = Array.from(document.getElementsByClassName("student"));
	const academicOutput = Array.from(document.getElementsByClassName("academic"));
	const outputElements = [...standardOutput, ...studentOutput, ...academicOutput];

	outputElements.forEach(output => {
		const outputPrice = Number(output.dataset.price);
		const isVisible = (
			(standard.checked && output.classList.contains("standard")) ||
			(student.checked && output.classList.contains("student")) ||
			(academic.checked && output.classList.contains("academic"))
		);
		output.style.display = isVisible ? "table-cell" : "none";
	});
}

/**
* Shows or hides cancelled and postponed events.
* With no filter applied, follows the checkbox; with a filter applied, always hides them.
*/
function toggleCancelledEventVisibility() {
	const isFiltered = Boolean(window.location.hash);
	if (!isFiltered) {
		cancelledCheckbox.disabled = false;
	}
	const hide = isFiltered || cancelledCheckbox.checked;
	document.querySelectorAll(".cancelled, .postponed").forEach((row) => {
		row.style.display = hide ? "none" : "table-row";
	});
}


/**
* Reads the current filters from the URL hash.
* Accepts e.g. "#analytical", "#loc=uk", "#analytical&loc=uk" and "#analytical&loc=uk&online=1".
* @returns {{topic: string, location: string, online: boolean}}
*/
function getFilterState() {
	const hash = decodeURIComponent(window.location.hash.slice(1));
	let topic = "";
	let location = "";
	let online = false;
	hash.split("&").forEach((part) => {
		if (part.startsWith("loc=")) {
			location = part.slice(4);
		} else if (part === "online=1") {
			online = true;
		} else if (part && !part.includes("=")) {
			topic = part;
		}
	});
	if (location in LOCATION_ALIASES) {
		location = LOCATION_ALIASES[location];
	}
	if (!(location in LOCATIONS)) {
		location = "";
	}
	return {topic, location, online};
}

/**
* Whether the "Show online events" checkbox applies to a location (i.e. a place is selected).
* @param {string} location - Location key, or "".
* @returns {boolean}
*/
function onlineOptionApplies(location) {
	return Boolean(location) && location !== "online";
}

/**
* Writes the filters to the URL hash, or removes the hash if there are no filters.
* @param {string} topic - Topic filter name, or "" for all topics.
* @param {string} location - Location key from LOCATIONS, or "" for all locations.
*/
function setFilterState(topic, location) {
	const parts = [];
	if (topic) {
		parts.push(topic);
	}
	if (location) {
		parts.push(`loc=${location}`);
	}
	if (showOnline && onlineOptionApplies(location)) {
		parts.push("online=1");
	}
	const baseUrl = `${window.location.pathname}${window.location.search}`;
	const newUrl = parts.length ? `${baseUrl}#${parts.join("&")}` : baseUrl;
	history.replaceState(null, "", newUrl);
}

/**
* Lists the row classes that count as a match for a topic filter.
* @param {string} topic - Topic filter name, e.g. "analytical".
* @returns {string[]}
*/
function getTopicClasses(topic) {
	const contentClass = `c${topic}`;
	// Rows marked "call" are relevant to all topics
	const classes = [contentClass, "call"];
	// Med chem is included under both chembio and synthesis
	if (["cchembio", "csynthesis"].includes(contentClass)) {
		classes.push("cmedchem");
	}
	// Process is included under synthesis
	if (contentClass === "csynthesis") {
		classes.push("cprocess");
	}
	if (contentClass in TOPIC_SYNONYMS) {
		classes.push(TOPIC_SYNONYMS[contentClass]);
	}
	return classes;
}

/**
* Shows the rows that match both the topic and the location in the URL hash, and updates the filter controls to match.
*/
function directLinkToSubset() {
	const {topic, location, online} = getFilterState();
	// Keep the checkbox preference in line with the URL when a place is selected
	if (onlineOptionApplies(location)) {
		showOnline = online;
	}
	const includeOnline = showOnline && onlineOptionApplies(location);
	const isFiltered = Boolean(topic || location);
	const topicClasses = topic ? getTopicClasses(topic) : null;
	let locationClasses = null;
	if (location) {
		locationClasses = [...LOCATIONS[location].classes, GLOBAL_CLASS];
		if (includeOnline) {
			locationClasses.push(ONLINE_CLASS);
		}
	}

	document.querySelectorAll("tr.body").forEach((row) => {
		const rowClasses = row.classList;
		const topicMatch = !topicClasses || topicClasses.some((c) => rowClasses.contains(c));
		const locationMatch = !locationClasses || locationClasses.some((c) => rowClasses.contains(c));
		row.style.display = (topicMatch && locationMatch) ? "table-row" : "none";
	});

	// Cancelled/postponed events are always hidden when a filter is applied
	if (isFiltered) {
		cancelledCheckbox.disabled = true;
		cancelledCheckbox.checked = true;
		toggleCancelledEventVisibility();
	} else {
		cancelledCheckbox.disabled = false;
		cancelledCheckbox.checked = false;
	}

	// Filter label
	const filterLabel = document.getElementById("filterLabel");
	const labelParts = [];
	if (topic) {
		labelParts.push(TOPIC_LABELS[topic] || topic);
	}
	if (location) {
		labelParts.push(LOCATIONS[location].label + (includeOnline ? " + online" : ""));
	}
	if (labelParts.length) {
		filterLabel.textContent = `Filter: ${labelParts.join(", ")}`;
	} else {
		filterLabel.textContent = isMobileDevice() ? "Filter: all" : "";
	}

	updateFilterControls(topic, location);
}

/**
* Highlights the active topic and location buttons and sets the mobile location menu.
* @param {string} topic - Current topic filter, or "".
* @param {string} location - Current location key, or "".
*/
function updateFilterControls(topic, location) {
	// Open a sidebar section if its filter is in use
	if (topic) {
		document.getElementById("topic-filter-section").open = true;
	}
	if (location) {
		document.getElementById("location-filter-section").open = true;
	}
	document.querySelectorAll("#insideBtnContainer .btnFilter").forEach((button) => {
		const isActive = (button.dataset.topic || "") === topic;
		button.classList.toggle("activeFilter", isActive);
		button.setAttribute("aria-pressed", isActive);
	});
	document.querySelectorAll("#insideLocBtnContainer .btnFilter").forEach((button) => {
		const isActive = (button.dataset.location || "") === location;
		button.classList.toggle("activeFilter", isActive);
		button.setAttribute("aria-pressed", isActive);
	});
	const locationSelect = document.getElementById("location-select");
	if (locationSelect) {
		locationSelect.value = location;
	}
	// "Show online events" checkboxes (sidebar and mobile): greyed out unless a place is selected
	const onlineDisabled = !onlineOptionApplies(location);
	document.querySelectorAll(".online-checkbox").forEach((checkbox) => {
		checkbox.checked = showOnline;
		checkbox.disabled = onlineDisabled;
		checkbox.closest(".online-toggle").classList.toggle("disabled", onlineDisabled);
	});
}

/**
* Applies a topic filter, keeping any location filter.
* @param {string} tabName - Topic filter name, e.g. "analytical".
*/
function applyFilter(tabName) {
	setFilterState(tabName, getFilterState().location);
	directLinkToSubset();
}

/**
* Removes the topic filter, keeping any location filter.
*/
function removeFilter() {
	applyFilter("");
}

/**
* Applies a location filter, keeping any topic filter.
* @param {string} location - Location key from LOCATIONS, or "" for all locations.
*/
function applyLocationFilter(location) {
	setFilterState(getFilterState().topic, location);
	directLinkToSubset();
}

/**
* Removes the location filter, keeping any topic filter.
*/
function removeLocationFilter() {
	applyLocationFilter("");
}

/**
* Includes or excludes online events alongside the selected place.
* @param {boolean} checked - Whether "Show online events" is ticked.
*/
function toggleOnlineEvents(checked) {
	showOnline = checked;
	const {topic, location} = getFilterState();
	setFilterState(topic, location);
	directLinkToSubset();
}

/**
* Mobile versions: as above, then close the filter menu.
*/
function applyFilterMobile(tabName) {
	applyFilter(tabName);
	filterHam.classList.remove("menuSlide");
}
function removeFilterMobile() {
	removeFilter();
	filterHam.classList.remove("menuSlide");
}
function applyLocationFilterMobile(location) {
	applyLocationFilter(location);
	filterHam.classList.remove("menuSlide");
}

/**
* Attaches a click event listener to the filter hamburger menu to toggle its visibility
*/
function eatFilterHamburger() {
	const filterHamburger = document.getElementById("filter-menu-hamburger");
	filterHamburger.addEventListener('click', function() {
		filterHam.classList.toggle("menuSlide");
	});
}

/**
* Check if the user is using a mobile device, based on screen width. 
* @returns {boolean} Whether or not the user is on a mobile device.
*/
function isMobileDevice() {
	return window.matchMedia("(max-width: 480px)").matches;
}

$(document).ready(function(){
	// Apply any filters in the URL
	directLinkToSubset();
	// Re-apply if the hash is edited by hand
	window.addEventListener("hashchange", directLinkToSubset);
	if (isMobileDevice()) {
		// Add 'onclick' listening event for filters on mobile devices
		eatFilterHamburger();
	}
});
