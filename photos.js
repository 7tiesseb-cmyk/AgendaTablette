(function () {
    'use strict';

    const input = document.getElementById('photoInput');
    const image = document.getElementById('photoGallery');

    let photos = [];
    let currentUrl = null;
    let currentIndex = -1;
    let lastHour = '';

    const request = indexedDB.open('AgendaTablettePhotos', 1);

    request.onupgradeneeded = function () {
        const db = request.result;

        if (!db.objectStoreNames.contains('photos')) {
            db.createObjectStore('photos', {
                keyPath: 'id',
                autoIncrement: true
            });
        }
    };

    request.onsuccess = function () {
        chargerPhotos();
    };

    request.onerror = function () {
        console.error('Impossible d’ouvrir la galerie locale.');
    };

    function chargerPhotos() {
        const db = request.result;
        const transaction = db.transaction('photos', 'readonly');
        const store = transaction.objectStore('photos');

        const lecture = store.getAll();

        lecture.onsuccess = function () {

            photos = lecture.result.filter(p =>
                p.image instanceof Blob
            );

            console.log("Nombre de photos :", photos.length);

            if (photos.length > 0) {
                changerPhoto();
            } else {
                console.warn("Aucune photo valide trouvée");
            }
        };

        lecture.onerror = function () {
            console.error("Erreur de lecture IndexedDB");
        };
    }

    input.addEventListener('change', function () {
        const fichiers = Array.from(input.files)
            .filter(f => f.type.startsWith('image/'));

        if (!fichiers.length) return;

        const db = request.result;
        const transaction = db.transaction('photos', 'readwrite');
        const store = transaction.objectStore('photos');

        // Remplacer la sélection précédente
        store.clear();

        fichiers.forEach(fichier => {
            store.add({
                nom: fichier.name,
                image: fichier
            });
        });

        transaction.oncomplete = function () {
            currentIndex = -1;
            chargerPhotos();
        };

        transaction.onerror = function () {
            console.error('Erreur d’enregistrement des photos.');
        };
    });

    function changerPhoto() {
        if (!photos.length) return;

        let index;

        if (photos.length === 1) {
            index = 0;
        } else {
            do {
                index = Math.floor(Math.random() * photos.length);
            } while (index === currentIndex);
        }

        currentIndex = index;

        const nouvelleUrl = URL.createObjectURL(
            photos[index].image
        );

        const ancienneUrl = currentUrl;

        image.onload = function () {
            if (ancienneUrl) {
                URL.revokeObjectURL(ancienneUrl);
            }
        };

        image.src = nouvelleUrl;
        currentUrl = nouvelleUrl;

        const maintenant = new Date();

        lastHour =
            maintenant.getFullYear() + '-' +
            maintenant.getMonth() + '-' +
            maintenant.getDate() + '-' +
            maintenant.getHours();
    }

    // Vérification toutes les 30 secondes
    setInterval(function () {
        const maintenant = new Date();

        const heure =
            maintenant.getFullYear() + '-' +
            maintenant.getMonth() + '-' +
            maintenant.getDate() + '-' +
            maintenant.getHours();

        if (heure !== lastHour && photos.length) {
            changerPhoto();
        }

    }, 30000);

})();