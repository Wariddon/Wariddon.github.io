"""relative import: . = package เดียวกัน"""
from .mathx import clamp

VAT = 0.07


def with_vat(amount):
    return round(clamp(amount, 0, 10**9) * (1 + VAT), 2)
