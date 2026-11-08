import './scanner.css';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import Quagga from '@ericblade/quagga2';
import Scanner from './scanner';
import Result from './product';
import { Link, useSearchParams } from 'react-router-dom';

// (for now, this is a straight rip from )
// https://github.com/ericblade/quagga2-react-example

const QuaggaImpl = () => {
    const [scanning, setScanning] = useState(false); // toggleable state for "should render scanner"
    const [cameras, setCameras] = useState([]); // array of available cameras, as returned by Quagga.CameraAccess.enumerateVideoDevices()
    const [cameraId, setCameraId] = useState(null); // id of the active camera device
    const [cameraError, setCameraError] = useState(null); // error message from failing to access the camera
    const [results, setResults] = useState([]); // list of scanned results
    const [torchOn, setTorch] = useState(false); // toggleable state for "should torch be on"
    const [manualEntry, setManualEntry] = useState(false); // user chose to type the product in instead of scanning
    const scannerRef = useRef(null); // reference to the scanner element in the DOM
    const [searchParams] = useSearchParams();
    const lookId = searchParams.get('look');

    // at start, we need to get a list of the available cameras.  We can do that with Quagga.CameraAccess.enumerateVideoDevices.
    // HOWEVER, Android will not allow enumeration to occur unless the user has granted camera permissions to the app/page.
    // AS WELL, Android will not ask for permission until you actually try to USE the camera, just enumerating the devices is not enough to trigger the permission prompt.
    // THEREFORE, if we're going to be running in Android, we need to first call Quagga.CameraAccess.request() to trigger the permission prompt.
    // AND THEN, we need to call Quagga.CameraAccess.release() to release the camera so that it can be used by the scanner.
    // AND FINALLY, we can call Quagga.CameraAccess.enumerateVideoDevices() to get the list of cameras.

    // Normally, I would place this in an application level "initialization" event, but for this demo, I'm just going to put it in a useEffect() hook in the App component.

    useEffect(() => {
        const enableCamera = async () => {
            await Quagga.CameraAccess.request(null, {});
        };
        const disableCamera = async () => {
            await Quagga.CameraAccess.release();
        };
        const enumerateCameras = async () => {
            const cameras = await Quagga.CameraAccess.enumerateVideoDevices();
            console.log('Cameras Detected: ', cameras);
            return cameras;
        };
        enableCamera()
        .then(disableCamera)
        .then(enumerateCameras)
        .then((cameras) => {
            setCameras(cameras);
            // Permission is granted by now, so start looking for a barcode without another tap.
            if (cameras.length > 0) setScanning(true);
        })
        .then(() => Quagga.CameraAccess.disableTorch()) // disable torch at start, in case it was enabled before and we hot-reloaded
        .catch((err) => setCameraError(err));

        // dev only: a pre-scanned value so we can test without lining up the camera
        if (process.env.NODE_ENV === 'development') {
            setResults([{ code: '0030878461993', format: 'ean_13' }]);
        }

        return () => disableCamera();
    }, []);

    // provide a function to toggle the torch/flashlight
    const onTorchClick = useCallback(() => {
        const torch = !torchOn;
        setTorch(torch);
        try {
            if (torch) {
                Quagga.CameraAccess.enableTorch();
            } else {
                Quagga.CameraAccess.disableTorch();
            }
        } catch (err) {
            console.error(err);
        }
    }, [torchOn, setTorch]);

    const handleDetected = (result) => {
        const isDuplicate = results.some(existingResult => existingResult.code === result.code);
        if (!isDuplicate) {
            setResults([...results, result]);
        }
    };

    return (
        <div className="page scannerPage">
            <Link className="backLink" to={lookId ? `/looks/${encodeURIComponent(lookId)}` : '/'}>&larr; Back to look</Link>
            <h1 className="scannerTitle">Add a product</h1>
            {cameraError ? <p role="alert" className="error-text">Could not start the camera ({String(cameraError.message || cameraError)}). Check camera permissions, or enter the product manually below.</p> : null}
            {cameras.length === 0 && !cameraError ? <p className="scannerStatus" role="status">Enumerating Cameras, browser may be prompting for permissions beforehand</p> : null}

            {/* Quagga adopts the canvas.drawingBuffer inside its target, so the canvas has to stay mounted while scanning is off. */}
            <div ref={scannerRef} className={scanning ? 'scannerRef' : 'scannerRef scannerRefIdle'}>
                <canvas className="drawingBuffer" width="640" height="480" />
                {scanning ? <Scanner scannerRef={scannerRef} cameraId={cameraId} facingMode="environment" onDetected={handleDetected} /> : null}
            </div>

            <div className="scannerControls">
                {cameras.length > 0 ? (
                    <select aria-label="Camera" onChange={(event) => setCameraId(event.target.value)}>
                        {cameras.map((camera) => (
                            <option key={camera.deviceId} value={camera.deviceId}>
                                {camera.label || camera.deviceId}
                            </option>
                        ))}
                    </select>
                ) : null}
                <button type="button" className={scanning ? undefined : 'btn-primary'} onClick={() => setScanning(!scanning)}>{scanning ? 'Stop' : 'Start'}</button>
                <button type="button" onClick={onTorchClick}>{torchOn ? 'Disable Torch' : 'Enable Torch'}</button>
                <button type="button" onClick={() => setManualEntry(!manualEntry)}>{manualEntry ? 'Cancel manual entry' : 'Enter product manually'}</button>
            </div>

            <h2 className="section-title scannerResultsTitle">Results</h2>
            {results.length === 0 && !manualEntry ? <p className="empty">None so far...</p> : null}
            <ul className="results">
                {results.map((result) => (<li key={result.code}><Result result={result} /></li>))}
                {manualEntry ? <li key="manual-entry"><Result result={{ code: '', format: 'manual' }} autoFocusName /></li> : null}
            </ul>
        </div>
    );
};

export default QuaggaImpl;
