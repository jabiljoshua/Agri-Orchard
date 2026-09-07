"""Data extraction module for crop recommendation ETL pipeline."""

import os
import logging
from typing import Dict, List, Optional, Union
import pandas as pd

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


def load_csv(file_path: str, **kwargs) -> pd.DataFrame:
    """
    Load raw dataset from CSV file.

    Parameters
    ----------
    file_path : str
        Path to the CSV file
    **kwargs
        Additional arguments passed to pd.read_csv

    Returns
    -------
    pd.DataFrame
        Loaded raw DataFrame
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"CSV file not found: {file_path}")

    df = pd.read_csv(file_path, **kwargs)
    logger.info(f"Loaded CSV: {file_path} | Shape: {df.shape} | Columns: {list(df.columns)}")
    return df


def load_excel(file_path: str, **kwargs) -> pd.DataFrame:
    """
    Load raw dataset from Excel file.

    Parameters
    ----------
    file_path : str
        Path to the Excel file
    **kwargs
        Additional arguments passed to pd.read_excel

    Returns
    -------
    pd.DataFrame
        Loaded raw DataFrame
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Excel file not found: {file_path}")

    df = pd.read_excel(file_path, **kwargs)
    logger.info(f"Loaded Excel: {file_path} | Shape: {df.shape} | Columns: {list(df.columns)}")
    return df


def load_json(file_path: str, **kwargs) -> pd.DataFrame:
    """
    Load raw dataset from JSON file.

    Parameters
    ----------
    file_path : str
        Path to the JSON file
    **kwargs
        Additional arguments passed to pd.read_json

    Returns
    -------
    pd.DataFrame
        Loaded raw DataFrame
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"JSON file not found: {file_path}")

    df = pd.read_json(file_path, **kwargs)
    logger.info(f"Loaded JSON: {file_path} | Shape: {df.shape} | Columns: {list(df.columns)}")
    return df


def extract_from_database(connection_string: str, query: str) -> pd.DataFrame:
    """
    Extract data from database using SQL query.

    Parameters
    ----------
    connection_string : str
        Database connection string
    query : str
        SQL query to execute

    Returns
    -------
    pd.DataFrame
        Query result as DataFrame
    """
    try:
        import sqlalchemy
        engine = sqlalchemy.create_engine(connection_string)
        df = pd.read_sql(query, engine)
        logger.info(f"Extracted from database | Shape: {df.shape} | Columns: {list(df.columns)}")
        return df
    except ImportError:
        logger.error("sqlalchemy not installed. Cannot extract from database.")
        raise


def extract_all(sources: List[Dict]) -> Dict[str, pd.DataFrame]:
    """
    Extract data from multiple sources.

    Parameters
    ----------
    sources : List[Dict]
        List of source configurations, each containing:
        - 'name': identifier for the source
        - 'type': 'csv', 'excel', 'json', or 'database'
        - 'path': file path (for file sources) or connection string (for database)
        - 'query': SQL query (for database source)
        - 'kwargs': additional arguments for pandas reader

    Returns
    -------
    Dict[str, pd.DataFrame]
        Dictionary mapping source names to DataFrames
    """
    results = {}
    for source in sources:
        name = source.get("name", "unnamed")
        stype = source.get("type", "csv")
        path = source.get("path", "")
        query = source.get("query", None)
        kwargs = source.get("kwargs", {})

        try:
            if stype == "csv":
                results[name] = load_csv(path, **kwargs)
            elif stype == "excel":
                results[name] = load_excel(path, **kwargs)
            elif stype == "json":
                results[name] = load_json(path, **kwargs)
            elif stype == "database":
                results[name] = extract_from_database(path, query)
            else:
                logger.warning(f"Unknown source type '{stype}' for {name}, skipping.")
        except Exception as e:
            logger.error(f"Failed to extract from source '{name}': {e}")
            results[name] = pd.DataFrame()

    return results