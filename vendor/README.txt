selfie_segmenter.tflite: MediaPipe Selfie Segmenter model (Google, Apache License 2.0),
from https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite
Used for the virtual background in video calls and screening.
segworker.js: worker that runs the selfie segmenter off the page (uses MediaPipe Tasks Vision 1.4.0 from cdn.jsdelivr.net, Apache License 2.0).
selfie_multiclass_256x256.tflite: MediaPipe Selfie Multiclass Segmenter model (Google, Apache License 2.0),
from https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite
bgworker.js: worker that removes the background of a candidate's full-body photo in the candidate's own browser (cv.html), same MediaPipe Tasks Vision 1.4.0.
