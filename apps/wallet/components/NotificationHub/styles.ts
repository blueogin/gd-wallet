import { animated } from "@react-spring/web"
import styled from "styled-components"

export const NotificationContainer = styled.div`
  position: fixed;
  z-index: 1000;
  width: 0 auto;
  bottom: 30px;
  padding: 0.75rem;
  left: 0px;
  right: 0px;
  display: flex;
  flex-direction: column;
  pointer-events: none;
  align-items: center;
  max-width: 768px;
  margin: 0 auto;
`

export const NotificationMessage = styled(animated.div)`
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
  width: 100%;
  margin-bottom: 1rem;
`

export const NotificationContent = styled.div`
  color: white;
  background: #242424;
  opacity: 0.9;
  font-size: 1em;
  border-radius: 0.375rem;
  display: flex;
  height: 3.5rem;
  padding: 0rem 0.75rem;
  align-items: center;
  gap: 0.75rem;
  flex-shrink: 0;
  align-self: stretch;
`

export const NotificationLife = styled(animated.div)`
  position: absolute;
  bottom: 0;
  left: 0px;
  width: auto;
  background-image: linear-gradient(
    -90deg,
    var(--color-goodwallet-gradient-from),
    var(--color-goodwallet-gradient-to)
  );
  height: 4px;
  border-radius: 0.375rem;
`

export const NotificationButton = styled.button`
  cursor: pointer;
  pointer-events: all;
  background: transparent;
  margin-left: auto;
`
