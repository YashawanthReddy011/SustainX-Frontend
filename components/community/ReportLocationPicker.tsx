"use client";

import { useEffect, useRef } from "react";

type Coordinates = { latitude: number | null; longitude: number | null };

export default function ReportLocationPicker({ latitude, longitude, onChange }: Coordinates & { onChange: (coordinates: Coordinates) => void }) {
	const element = useRef<HTMLDivElement>(null);
	const mapRef = useRef<import("leaflet").Map | null>(null);
	const markerRef = useRef<import("leaflet").Marker | null>(null);
	const onChangeRef = useRef(onChange);
	onChangeRef.current = onChange;

	useEffect(() => {
		let cancelled = false;
		let map: import("leaflet").Map | null = null;
		void import("leaflet").then((L) => {
			if (cancelled || !element.current) return;
			const hasPosition = typeof latitude === "number" && typeof longitude === "number";
			map = L.map(element.current, { scrollWheelZoom: false }).setView(hasPosition ? [latitude!, longitude!] : [20.5937, 78.9629], hasPosition ? 12 : 4);
			mapRef.current = map;
			L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "&copy; OpenStreetMap contributors" }).addTo(map);
			if (hasPosition) markerRef.current = L.marker([latitude!, longitude!]).addTo(map);
			map.on("click", (event) => {
				const position = { latitude: Number(event.latlng.lat.toFixed(6)), longitude: Number(event.latlng.lng.toFixed(6)) };
				if (!markerRef.current) markerRef.current = L.marker([position.latitude, position.longitude]).addTo(map!);
				else markerRef.current.setLatLng([position.latitude, position.longitude]);
				onChangeRef.current(position);
			});
			window.setTimeout(() => map?.invalidateSize(), 0);
		}).catch(() => undefined);
		return () => { cancelled = true; map?.remove(); mapRef.current = null; markerRef.current = null; };
	}, []);

	useEffect(() => {
		if (!mapRef.current) return;
		if (typeof latitude !== "number" || typeof longitude !== "number") {
			markerRef.current?.remove(); markerRef.current = null; return;
		}
		if (markerRef.current) markerRef.current.setLatLng([latitude, longitude]);
	}, [latitude, longitude]);

	return <div><div ref={element} role="application" aria-label="Choose an approximate community report location on the map" className="h-56 w-full rounded-xl border border-[#d9e5dc] bg-[#e9f2e9]" /><button type="button" onClick={() => onChangeRef.current({ latitude: null, longitude: null })} disabled={latitude === null || longitude === null} className="mt-2 text-xs font-bold text-[#0f5132] underline disabled:opacity-50">Clear map pin</button></div>;
}
