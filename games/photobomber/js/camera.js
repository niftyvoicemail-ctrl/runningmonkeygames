// =====================================================
// CAMERA CAPTURE
// =====================================================

const cameraOverlay = document.getElementById("cameraOverlay");
const cameraStatus = document.getElementById("cameraStatus");
const camVideo = document.getElementById("camVideo");
const takePhotoBtn = document.getElementById("takePhotoBtn");

let camStream = null;

// --------------------------------
// OPEN CAMERA
// --------------------------------

function openCam()
{
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    {
        showCameraFallback("This browser doesn't support camera access.\nPlease load a photo from your device.");
        return;
    }

    navigator.mediaDevices.getUserMedia(
        {
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
            audio: false
        }
    )
        .then(gotStream)
        .catch(() =>
        {
            // rear camera not available - try any camera
            navigator.mediaDevices.getUserMedia(
                {
                    video: { width: { ideal: 1920 }, height: { ideal: 1080 } },
                    audio: false
                }
            )
                .then(gotStream)
                .catch(err =>
                {
                    let msg = "No camera found.\nPlease load a photo from your device.";
                    if(err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
                        msg = "Camera access blocked.\nPlease load a photo from your device.";
                    }
                    else if(err.name === "NotReadableError") {
                        msg = "Camera is in use by another app.\nPlease load a photo instead.";
                    }
                    showCameraFallback(msg);
                });
        });
}

// --------------------------------
// GOT STREAM
// --------------------------------

function gotStream(stream)
{
    camStream = stream;
    camVideo.srcObject = stream;

    camVideo.onplaying = () =>
    {
        takePhotoBtn.disabled = false;
        cameraStatus.textContent = "Point the camera, then take your photo";
    };

    camVideo.play().catch(() => {});
}

// --------------------------------
// CAMERA UNAVAILABLE / FALLBACK
// --------------------------------

function showCameraFallback(msg)
{
    cameraStatus.textContent = msg;
    takePhotoBtn.disabled = true;
    takePhotoBtn.style.display = "none"; // Hide "Take Photo" if the camera failed
}

// --------------------------------
// STOP CAMERA
// --------------------------------

function stopCam()
{
    if(camStream)
    {
        camStream.getTracks().forEach(track => track.stop());
        camStream = null;
    }
}

// --------------------------------
// TAKE PHOTO
// --------------------------------

function doSnap()
{
    if(!camVideo.videoWidth) return;

    const tmp = document.createElement("canvas");
    tmp.width = camVideo.videoWidth;
    tmp.height = camVideo.videoHeight;
    tmp.getContext("2d").drawImage(camVideo, 0, 0);

    mapImage.src = tmp.toDataURL("image/jpeg", 0.9);

    stopCam();
    cameraOverlay.classList.add("hidden");
}

takePhotoBtn.addEventListener("click", doSnap);

// --------------------------------
// START CAMERA CAPTURE
// --------------------------------

function startCameraCapture()
{
    cameraOverlay.classList.remove("hidden");
    cameraStatus.textContent = "Requesting camera access...";
    
    takePhotoBtn.disabled = true;
    takePhotoBtn.style.display = "block"; // Reset in case it was hidden

    // Create the "Load from Device" button if it doesn't exist yet
    let loadBtn = document.getElementById("loadPhotoBtn");
    if (!loadBtn) {
        loadBtn = document.createElement("button");
        loadBtn.id = "loadPhotoBtn";
        loadBtn.textContent = "OR LOAD PHOTO FROM DEVICE";
        loadBtn.style.marginTop = "20px";
        loadBtn.style.padding = "14px 28px";
        loadBtn.style.fontSize = "18px";
        loadBtn.style.cursor = "pointer";
        loadBtn.style.fontFamily = "inherit";
        
        // When clicked, open the hidden file picker from index.html
        loadBtn.addEventListener("click", () => {
            const fileInput = document.getElementById("mapPickerInput");
            if (fileInput) fileInput.click();
        });

        cameraOverlay.appendChild(loadBtn);

        // When a file is selected, close the camera overlay automatically
        const fileInput = document.getElementById("mapPickerInput");
        if (fileInput) {
            fileInput.addEventListener("change", () => {
                cameraOverlay.classList.add("hidden");
                stopCam();
            });
        }
    }

    openCam();
}