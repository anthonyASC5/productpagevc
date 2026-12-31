// Loads before the page is drawn, so the intro shows once per visit without a flash.
document.documentElement.classList.add("js");try{if(sessionStorage.introSeen)document.documentElement.classList.add("intro-seen")}catch{}
