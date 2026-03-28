"use client";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import data from "./data/diagram.json";

import { govern_y, govern_x } from "./data/ball-element-01";
const Excalidraw = dynamic(
    async () => (await import("@excalidraw/excalidraw")).Excalidraw,
    { ssr: false }
);

const BASE_X = 362; // original center x from diagram.json
const BASE_Y = 220; // original center y from diagram.json

export default function Anim() {
    const [api, setApi] = useState<any>(null);
    const startTimeRef = useRef<number | null>(null);

    // Load initial scene once API is ready
    useEffect(() => {
        if (!api) return;
        import("@excalidraw/excalidraw").then(({ convertToExcalidrawElements }) => {
            const elements = convertToExcalidrawElements(data.elements);
            api.updateScene({ elements });
        });
    }, [api]);

    // Animation loop — t is recomputed on every tick
    useEffect(() => {
        if (!api) return;

        // Record start time the first time the loop kicks off
        startTimeRef.current = Date.now();

        const interval = setInterval(() => {
            const t = Date.now() - startTimeRef.current!; // ← inside the callback

            import("@excalidraw/excalidraw").then(({ convertToExcalidrawElements }) => {
                const updatedArray = data.elements.map(item => {
                    if (item.id === "ball-element-01") {
                        return {
                            ...item,
                            x: BASE_X + govern_x(item.x, t),
                            y: BASE_Y + govern_y(item.y, t),
                        };
                    }
                    return item;
                });

                const elements = convertToExcalidrawElements(updatedArray);
                api.updateScene({ elements });
            });
        }, 16); // ~60fps

        return () => clearInterval(interval);
    }, [api]);

    return (
        <div style={{ height: "100vh" }}>
            <Excalidraw
                theme="dark"
                initialData={{ appState: { viewModeEnabled: true } }}
                excalidrawAPI={(api) => setApi(api)}
            />
        </div>
    );
}

