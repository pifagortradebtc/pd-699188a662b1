try { if (!sessionStorage.getItem('film-new')) { sessionStorage.setItem('film-new', '1'); location.reload(); } } catch (e) {}
