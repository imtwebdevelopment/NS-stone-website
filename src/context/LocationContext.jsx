import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { checkPincodeApi } from '../services/api';
import { useAuth } from './AuthContext';

const LocationContext = createContext();

const DEFAULT_GUEST_LOCATION = {
  pincode: '560001',
  city: 'Bengaluru',
  state: 'Karnataka',
  serviceable: true,
  distanceKm: 0,
  warehouseName: 'Bengaluru Central Hub',
  estimatedDelivery: 'Delivery in 60 mins',
  deliveryMessage: 'Express dispatch available from our Bengaluru hub.'
};

export const LocationProvider = ({ children }) => {
  const { user, isAuthenticated, updateProfile } = useAuth();
  const prevAuthRef = useRef(isAuthenticated);

  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('ns_stone_guest_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.pincode) return parsed;
      }
    } catch (e) {}
    return DEFAULT_GUEST_LOCATION;
  });

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Sync location when auth state or user's default address changes
  useEffect(() => {
    let active = true;

    if (isAuthenticated && user) {
      // Clear any guest location so it never leaks into authenticated session
      localStorage.removeItem('ns_stone_guest_location');

      const defaultAddr = user.addresses?.find(a => a.isDefault) || user.addresses?.[0];
      if (defaultAddr?.pincode) {
        checkPincodeApi(defaultAddr.pincode)
          .then(data => {
            if (!active) return;
            setLocation({
              pincode: defaultAddr.pincode,
              city: data.city || defaultAddr.city || '',
              state: data.state || defaultAddr.state || '',
              serviceable: Boolean(data.serviceable),
              estimatedDelivery: data.estimatedDelivery || '',
              deliveryMessage: data.deliveryMessage || data.message || ''
            });
          })
          .catch(() => {
            if (!active) return;
            setLocation({
              pincode: defaultAddr.pincode,
              city: defaultAddr.city || '',
              state: defaultAddr.state || '',
              serviceable: true,
              estimatedDelivery: 'Standard Delivery',
              deliveryMessage: ''
            });
          });
      } else {
        setLocation(null);
      }
    } else if (prevAuthRef.current && !isAuthenticated) {
      // User just logged out: clear authenticated location and reset to guest default
      localStorage.removeItem('ns_stone_guest_location');
      localStorage.removeItem('ns_stone_location');
      setLocation(DEFAULT_GUEST_LOCATION);
    }

    prevAuthRef.current = isAuthenticated;
    return () => {
      active = false;
    };
  }, [isAuthenticated, user]);

  // Persist guest location only when not authenticated
  useEffect(() => {
    if (!isAuthenticated) {
      try {
        if (location?.pincode) {
          localStorage.setItem('ns_stone_guest_location', JSON.stringify(location));
        } else {
          localStorage.removeItem('ns_stone_guest_location');
        }
      } catch (e) {}
    }
  }, [location, isAuthenticated]);

  const checkAndSetPincode = async pincode => {
    const cleanPin = String(pincode || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      return {
        serviceable: false,
        pincode: cleanPin,
        message: 'Please enter a valid 6-digit Indian pincode.'
      };
    }

    const data = await checkPincodeApi(cleanPin);
    const nextLocation = data.serviceable
      ? {
          pincode: data.pincode,
          city: data.city,
          state: data.state,
          serviceable: true,
          estimatedDelivery: data.estimatedDelivery,
          deliveryMessage: data.deliveryMessage || ''
        }
      : {
          pincode: cleanPin,
          city: data.city || '',
          state: data.state || '',
          serviceable: false,
          estimatedDelivery: '',
          deliveryMessage: data.message || 'Currently unavailable at your location.'
        };

    // If logged in and serviceable, update the customer's default saved address in MongoDB
    if (isAuthenticated && user) {
      const existingAddresses = Array.isArray(user.addresses) ? user.addresses : [];
      if (existingAddresses.length === 0) {
        return {
          ...nextLocation,
          needsAddress: true,
          message: 'Please add a delivery address in My Profile → Saved Addresses.'
        };
      }

      if (data.serviceable) {
        const defaultIdx = existingAddresses.findIndex(a => a.isDefault);
        const targetIdx = defaultIdx !== -1 ? defaultIdx : 0;
        const updatedAddresses = existingAddresses.map((addr, idx) =>
          idx === targetIdx
            ? {
                ...addr,
                pincode: data.pincode,
                city: data.city || addr.city,
                state: data.state || addr.state,
                isDefault: true
              }
            : { ...addr, isDefault: false }
        );
        await updateProfile({ addresses: updatedAddresses });
      }
    }

    setLocation(nextLocation);
    return nextLocation;
  };

  return (
    <LocationContext.Provider
      value={{
        location,
        setLocation,
        checkAndSetPincode,
        isLocationModalOpen,
        setIsLocationModalOpen
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationContext = () => useContext(LocationContext);
