import Image, { StaticImageData } from "next/image"
import React, { useRef, useState } from "react"
import { GoDotFill } from "react-icons/go"
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io"

import slide1 from "../slider-icons/slide1.svg"
import slide2 from "../slider-icons/slide2.svg"
import slide3 from "../slider-icons/slide3.svg"
import slide4 from "../slider-icons/slide4.svg"
import styles from "./Onboarding.module.css"
import { PrimaryButton } from "@/components/Form/Button/Button"
import { Logo } from "@/components/Typo/Logo"
import { useTranslation } from "@/translations"
import Typography from "@/ui/typography/Typography"

export const Onboarding = (props: { close: () => void }) => {
  const { translations } = useTranslation()

  const slides = translations.onboarding.slides.map((slide, index) => ({
    src: [slide1, slide2, slide3, slide4][index] as StaticImageData,
    ...slide,
  }))

  const [currentSlide, setCurrentSlide] = useState(0)
  const sliderContainer = useRef<HTMLDivElement>(null)

  const scrollToSlide = (index: number) => {
    if (!sliderContainer.current) return

    sliderContainer.current.scrollTo({
      left: sliderContainer.current.clientWidth * index,
      behavior: "smooth",
    })
  }

  return (
    <div className={styles.container}>
      <Logo className="m-auto" />

      <div
        className={styles.sliderContainer}
        ref={sliderContainer}
        onScroll={(e) => {
          const { scrollLeft, clientWidth } = e.currentTarget
          const slideIndex = Math.round(scrollLeft) / clientWidth
          if (slideIndex === currentSlide) return
          setCurrentSlide(slideIndex)
        }}
      >
        {slides.map((slide) => (
          <div key={slide.title} className={styles.slide}>
            <Image src={slide.src} alt={slide.title} />
            <Typography align="center" style="24-600">
              {slide.title}
            </Typography>
            <Typography align="center" style="16-400" color="--color-dark-grey">
              {slide.description}
            </Typography>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <div className={styles.navigation}>
          <button
            type="button"
            title="prev"
            onClick={() => {
              if (currentSlide > 0) {
                setCurrentSlide(currentSlide - 1)
                scrollToSlide(currentSlide - 1)
              }
            }}
            className={styles.arrowButton}
          >
            <IoIosArrowBack color={currentSlide === 0 ? "grey" : "white"} />
          </button>

          <div className={styles.dots}>
            {slides.map((_, index) => (
              <GoDotFill
                key={index}
                onClick={() => {
                  setCurrentSlide(index)
                  scrollToSlide(index)
                }}
                size={16}
                color={index === currentSlide ? "white" : "grey"}
              />
            ))}
          </div>

          <button
            type="button"
            title="next"
            onClick={() => {
              if (currentSlide < slides.length - 1) {
                setCurrentSlide(currentSlide + 1)
                scrollToSlide(currentSlide + 1)
              }
            }}
            className={styles.arrowButton}
            disabled={currentSlide === slides.length - 1}
          >
            <IoIosArrowForward
              color={currentSlide === slides.length - 1 ? "grey" : "white"}
            />
          </button>
        </div>
        <div style={{ width: "100%" }}>
          <PrimaryButton onClick={props.close}>Sign In</PrimaryButton>
        </div>
      </div>
    </div>
  )
}
