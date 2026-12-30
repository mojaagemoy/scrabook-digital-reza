document.addEventListener("DOMContentLoaded", function () {
  const bookElement = document.getElementById("book");
  const prevButton = document.getElementById("prevButton");
  const nextButton = document.getElementById("nextButton");
  const pageIndicator = document.getElementById("pageIndicator");

  if (!window.St || !window.St.PageFlip) {
    pageIndicator.textContent = "Library not loaded";
    prevButton.disabled = true;
    nextButton.disabled = true;
    console.error("StPageFlip gagal dimuat.");
    return;
  }

  const pageFlip = new St.PageFlip(bookElement, {
    width: 400,
    height: 560,

    size: "stretch",

    minWidth: 250,
    maxWidth: 450,

    minHeight: 350,
    maxHeight: 630,

    maxShadowOpacity: 0.5,

    showCover: true,
    flippingTime: 1000,
    usePortrait: true,
    autoSize: true,
    mobileScrollSupport: false,
    drawShadow: true,
    showPageCorners: true,
    swipeDistance: 30,
    clickEventForward: true,
  });

  pageFlip.loadFromHTML(bookElement.querySelectorAll(".page"));

  // Mengatur posisi buku
  function updateBookPosition() {
    const current = pageFlip.getCurrentPageIndex();
    const total = pageFlip.getPageCount();
    const isPortrait = pageFlip.getOrientation() === "portrait";

    bookElement.classList.toggle("single-page", isPortrait);

    bookElement.classList.toggle("front-closed", !isPortrait && current === 0);

    bookElement.classList.toggle(
      "back-closed",
      !isPortrait && current === total - 1,
    );
  }

  // Mengatur navigasi
  function updateControls() {
    const current = pageFlip.getCurrentPageIndex();
    const total = pageFlip.getPageCount();

    prevButton.disabled = current === 0;
    nextButton.disabled = current >= total - 1;

    if (current === 0) {
      pageIndicator.textContent = "Cover";
      nextButton.textContent = "Open the book →";
    } else if (current >= total - 1) {
      pageIndicator.textContent = "The End";
      nextButton.textContent = "Next →";
    } else {
      pageIndicator.textContent = `${current + 1} / ${total}`;

      nextButton.textContent = "Next →";
    }

    updateBookPosition();
  }

  prevButton.addEventListener("click", function () {
    pageFlip.flipPrev();
  });

  nextButton.addEventListener("click", function () {
    pageFlip.flipNext();
  });

  pageFlip.on("flip", updateControls);

  pageFlip.on("changeOrientation", updateControls);

  pageFlip.on("changeState", function (event) {
    if (event.data === "read") {
      updateControls();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (
      document.getElementById("photoModal").open ||
      document.getElementById("letterModal").open
    ) {
      return;
    }

    if (event.key === "ArrowRight") {
      pageFlip.flipNext();
    }

    if (event.key === "ArrowLeft") {
      pageFlip.flipPrev();
    }
  });

  // ==================================
  // INTERACTIVE PHOTO GALLERY
  // ==================================

  const photoModal = document.getElementById("photoModal");
  const modalImage = document.getElementById("modalImage");
  const modalCaption = document.getElementById("modalCaption");
  const closePhoto = document.getElementById("closePhoto");

  bookElement.addEventListener("click", function (event) {
    const button = event.target.closest(".photo-button");

    if (!button) return;

    event.stopPropagation();

    modalImage.src = button.dataset.photo;
    modalImage.alt = button.dataset.caption;
    modalCaption.textContent = button.dataset.caption;

    if (!photoModal.open) {
      photoModal.showModal();
    }
  });

  closePhoto.addEventListener("click", function () {
    photoModal.close();
  });

  photoModal.addEventListener("click", function (event) {
    if (event.target === photoModal) {
      photoModal.close();
    }
  });

  // ==================================
  // INTERACTIVE BIRTHDAY LETTER
  // ==================================

  const letterModal = document.getElementById("letterModal");
  const closeLetter = document.getElementById("closeLetter");

  let activeEnvelope = null;

  bookElement.addEventListener("click", function (event) {
    const envelope = event.target.closest(".interactive-envelope");

    if (!envelope) return;

    event.stopPropagation();

    if (envelope.classList.contains("opened")) return;

    activeEnvelope = envelope;

    envelope.classList.add("opened");

    setTimeout(function () {
      if (!letterModal.open) {
        letterModal.showModal();
      }
    }, 1400);
  });

  closeLetter.addEventListener("click", function () {
    letterModal.close();
  });

  letterModal.addEventListener("click", function (event) {
    if (event.target === letterModal) {
      letterModal.close();
    }
  });

  letterModal.addEventListener("close", function () {
    if (activeEnvelope) {
      activeEnvelope.classList.remove("opened");
      activeEnvelope = null;
    }
  });

  // INTERACTIVE ADVENTURE LIST
  const adventureItems = document.querySelectorAll(".adventure-item");

  adventureItems.forEach(function (item) {
    const key = "reza-adventure-" + item.dataset.task;

    let saved = false;
    try {
      saved = localStorage.getItem(key) === "true";
    } catch (error) {
      console.warn("Adventure list storage unavailable.");
    }

    item.classList.toggle("completed", saved);
    item.setAttribute("aria-pressed", String(saved));

    // Mencegah halaman buku ikut terbalik
    ["mousedown", "touchstart", "pointerdown"].forEach(function (eventName) {
      item.addEventListener(eventName, function (event) {
        event.stopPropagation();
      });
    });

    item.addEventListener("click", function (event) {
      event.stopPropagation();

      const completed = item.classList.toggle("completed");

      item.setAttribute("aria-pressed", String(completed));

      try {
        localStorage.setItem(key, String(completed));
      } catch (error) {
        console.warn("Adventure list storage unavailable.");
      }
    });
  });

  // BIRTHDAY CAKE - MICROPHONE DETECTION
  {
    const cake = document.getElementById("birthdayCake");
    const button = document.getElementById("blowCandles");
    const manualButton = document.getElementById("manualBlow");
    const message = document.getElementById("wishMessage");
    const confetti = document.getElementById("birthdayConfetti");

    if (!cake || !button || !manualButton || !message || !confetti) return;

    let audioContext;
    let microphoneStream;
    let animationId;
    let listeningTimer;
    let session = 0;

    let listening = false;
    let blown = false;

    const colors = ["#d69ab8", "#99b8d9", "#f3cd89", "#ffffff", "#b981a0"];

    // Mencegah halaman buku ikut terbalik
    [button, manualButton].forEach(function (element) {
      ["mousedown", "touchstart", "pointerdown"].forEach(function (eventName) {
        element.addEventListener(eventName, function (event) {
          event.stopPropagation();
        });
      });
    });

    // Confetti
    function createConfetti() {
      confetti.innerHTML = "";

      for (let i = 0; i < 60; i++) {
        const piece = document.createElement("span");

        piece.className = "birthday-confetti-piece";
        piece.style.left = Math.random() * 100 + "%";
        piece.style.backgroundColor =
          colors[Math.floor(Math.random() * colors.length)];

        piece.style.animationDelay = Math.random() * 0.5 + "s";

        confetti.appendChild(piece);

        piece.addEventListener("animationend", function () {
          piece.remove();
        });
      }
    }

    // Mematikan mikrofon
    function stopMicrophone() {
      listening = false;
      session++;

      clearTimeout(listeningTimer);
      cancelAnimationFrame(animationId);

      if (microphoneStream) {
        microphoneStream.getTracks().forEach(function (track) {
          track.stop();
        });

        microphoneStream = null;
      }

      if (audioContext && audioContext.state !== "closed") {
        audioContext.close().catch(function () {});
      }

      audioContext = null;
    }

    // Memadamkan lilin
    function extinguishCandles() {
      stopMicrophone();

      blown = true;

      cake.classList.add("blown");

      message.textContent = "Happy 23rd Birthday, Reza! ♡";

      button.textContent = "Make another wish";
      manualButton.hidden = true;

      createConfetti();
    }

    // Menyalakan kembali lilin
    function resetCandles() {
      stopMicrophone();

      blown = false;

      cake.classList.remove("blown");

      message.textContent = "Close your eyes and make a wish.";

      button.textContent = "Make a Wish ♡";
      manualButton.hidden = false;

      confetti.innerHTML = "";
    }

    // Mengaktifkan mikrofon
    async function startMicrophone() {
      if (!navigator.mediaDevices?.getUserMedia) {
        message.textContent = "Microphone unavailable. Try without it.";
        return;
      }

      listening = true;

      const currentSession = ++session;

      button.textContent = "Cancel";
      message.textContent = "Allow microphone access...";

      try {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;

        const context = new AudioContextClass();

        audioContext = context;

        await context.resume();
        if (currentSession !== session) return;

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });

        // Jika proses dibatalkan saat meminta izin
        if (currentSession !== session) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        microphoneStream = stream;

        const analyser = context.createAnalyser();

        analyser.fftSize = 2048;

        const source = context.createMediaStreamSource(stream);

        source.connect(analyser);

        const data = new Float32Array(analyser.fftSize);

        let blowStart = null;
        let baseline = 0;
        let samples = 0;

        const calibrationStart = performance.now();

        message.textContent = "Get ready...";

        function detectBlow() {
          if (!listening) return;

          analyser.getFloatTimeDomainData(data);

          let sum = 0;

          for (let i = 0; i < data.length; i++) {
            sum += data[i] * data[i];
          }

          const volume = Math.sqrt(sum / data.length);
          const now = performance.now();

          // Mengukur suara sekitar terlebih dahulu
          if (now - calibrationStart < 800) {
            baseline += volume;
            samples++;

            animationId = requestAnimationFrame(detectBlow);
            return;
          }

          message.textContent = "Make a wish and blow the candles...";

          const threshold = Math.max(
            0.045,
            (baseline / Math.max(samples, 1)) * 3.5,
          );

          if (volume > threshold) {
            if (blowStart === null) {
              blowStart = now;
            }

            if (now - blowStart > 180) {
              extinguishCandles();
              return;
            }
          } else {
            blowStart = null;
          }

          animationId = requestAnimationFrame(detectBlow);
        }

        detectBlow();

        // Mikrofon otomatis berhenti setelah 25 detik
        listeningTimer = setTimeout(function () {
          stopMicrophone();
          button.textContent = "Make a Wish ♡";
          message.textContent = "Try again whenever you're ready.";
        }, 25000);
      } catch (error) {
        if (currentSession !== session) return;

        stopMicrophone();

        button.textContent = "Try again";

        message.textContent =
          "Microphone unavailable. You can still make a wish ♡";

        console.error(error);
      }
    }

    // Tombol utama
    button.addEventListener("click", function (event) {
      event.stopPropagation();

      if (blown) {
        resetCandles();
      } else if (listening) {
        stopMicrophone();

        button.textContent = "Make a Wish ♡";

        message.textContent = "Close your eyes and make a wish.";
      } else {
        startMicrophone();
      }
    });

    // Tombol alternatif tanpa mikrofon
    manualButton.addEventListener("click", function (event) {
      event.stopPropagation();
      extinguishCandles();
    });

    // Berhenti mendengarkan ketika halaman buku dibalik.
    pageFlip.on("flip", function () {
      if (listening) {
        stopMicrophone();
        button.textContent = "Make a Wish ♡";
        message.textContent = "Close your eyes and make a wish.";
      }
    });

    // Berhenti menggunakan mikrofon saat meninggalkan website
    window.addEventListener("pagehide", stopMicrophone);

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && listening) {
        stopMicrophone();
        button.textContent = "Make a Wish ♡";
        message.textContent = "Close your eyes and make a wish.";
      }
    });
  }

  updateControls();
});
