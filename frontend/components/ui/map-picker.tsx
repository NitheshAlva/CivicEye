"use client";
import { useEffect, useRef } from "react";

interface MapPickerProps {
  onSelect: (data: { address: string; latitude: number; longitude: number }) => void;
  onClose: () => void;
}

export default function MapPicker({ onSelect, onClose }: MapPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.google) return;

    const map = new google.maps.Map(mapRef.current!, {
      center: { lat: 12.9716, lng: 77.5946 },
      zoom: 13,
    });

    // Show current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const userPos = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        map.setCenter(userPos);
        new google.maps.Marker({
          position: userPos,
          map,
          title: "You are here",
          icon: { url: "http://maps.google.com/mapfiles/ms/icons/blue-dot.png" },
        });
      });
    }

    let marker: google.maps.Marker | null = null;

    map.addListener("click", async (e) => {
      const lat = e.latLng!.lat();
      const lng = e.latLng!.lng();

      if (marker) marker.setMap(null);

      marker = new google.maps.Marker({ position: { lat, lng }, map });

      const res = await fetch(`/api/reverseGeocode?lat=${lat}&lng=${lng}`);
      const data = await res.json();

      console.log("MapPicker sending data to parent:", data);
      onSelect(data); // send data to parent
      onClose(); // close modal
    });
  }, [onSelect, onClose]);

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="w-11/12 md:w-3/4 h-96 bg-white rounded shadow-lg relative">
        <button
          onClick={onClose}
          className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded z-50"
        >
          X
        </button>
        <div ref={mapRef} className="w-full h-full rounded" />
      </div>
    </div>
  );
}
